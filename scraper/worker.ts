import { Worker, Job } from 'bullmq';
import { redis } from '../lib/redisClient';
import { pool, queryWithRetry } from '../lib/mysqlPool';
import { fetchWithPlaywright } from './fetcher';
import { parseSulekhaPage } from './parser';
import { validateAndClean } from './validator';
import { saveLead, flushLeads } from './storage';
import { claimUrl, markDone, markFailed } from './urlQueue';
import { getSmartDelay, rotateTorCircuit, refreshProxyPool, getProxy } from './antiBot';
import { initRobotsCheck, isAllowed } from './robots';
import { syncToElasticsearch } from './esSync';
import { discoverUrls } from './discovery';
import { CONFIG } from '../config';
import { startScraping, syncQueue, discoveryQueue, scrapeQueue } from '../lib/bullmqQueues';
console.log('--------------------------------------------------');
console.log('🚀 [WORKER] Starting Scraping Engine v1.2');
console.log(`📡 [WORKER] Target DB: ${CONFIG.DB.host}`);
console.log('--------------------------------------------------');

let requestCount = 0;

async function isLeadsLimitReached(jobId: number): Promise<boolean> {
  const [rows]: any = await queryWithRetry(
    'SELECT leads_collected, leads_limit FROM scraping_jobs WHERE id = ?',
    [jobId]
  );
  if (rows.length > 0 && rows[0].leads_limit > 0) {
    return rows[0].leads_collected >= rows[0].leads_limit;
  }
  return false;
}

// Discovery Worker — runs discovery + starts scraping in parallel
const discoveryWorker = new Worker(CONFIG.QUEUES.discovery, async (job: Job) => {
  const { jobId, keyword, location_filter, leads_limit } = job.data;
  console.log(`[Discovery Worker] Starting for "${keyword}" in "${location_filter}" (jobId=${jobId}, leads_limit=${leads_limit})`);
  
  try {
    await queryWithRetry('UPDATE scraping_jobs SET status = ? WHERE id = ?', ['running', jobId]);

    // Start scraping loop BEFORE discovery — picks up URLs as they're added
    const scrapingInterval = setInterval(async () => {
      try { await startScraping(jobId); } catch {}
    }, 5000);

    const foundCount = await discoverUrls(keyword, location_filter, leads_limit, jobId);
    console.log(`[Discovery Worker] Discovered ${foundCount} URLs.`);

    clearInterval(scrapingInterval);
    
    await queryWithRetry('UPDATE scraping_jobs SET total_urls_estimate = ? WHERE id = ?', [foundCount, jobId]);

    if (foundCount === 0) {
      await queryWithRetry('UPDATE scraping_jobs SET status = ? WHERE id = ?', ['completed', jobId]);
      console.log(`[Job ${jobId}] No profiles found. Job marked as COMPLETED.`);
      return;
    }

    // Final call to pick up any remaining URLs
    await startScraping(jobId, keyword);
  } catch (error) {
    console.error(`[Discovery Worker] Failed:`, error);
    await queryWithRetry('UPDATE scraping_jobs SET status = ? WHERE id = ?', ['failed', jobId]);
  }
}, {
  connection: redis,
  concurrency: 2,
  lockDuration: 300000,
});

// Scrape Worker — processes individual profile URLs
const scrapeWorker = new Worker(CONFIG.QUEUES.scrape, async (job: Job) => {
  const { url, jobId, category } = job.data;
  console.log(`[Job ${job.id}] Processing: ${url} (Category: ${category || 'N/A'})`);

  if (jobId && await isLeadsLimitReached(jobId)) {
    console.log(`[Job ${job.id}] Leads limit reached, skipping.`);
    await markDone(url);
    return;
  }

  if (!isAllowed(url)) {
    console.warn(`[Skip] Disallowed by robots.txt: ${url}`);
    await markDone(url);
    return;
  }

  const claimed = await claimUrl(url);
  if (!claimed) return; 

  requestCount++;
  if (CONFIG.SCRAPER.useTor && requestCount % 50 === 0) {
    await rotateTorCircuit();
  }

  const proxy = getProxy();
  const html = await fetchWithPlaywright(url, proxy || undefined);

  if (!html) {
    console.error(`[Fail] Could not fetch: ${url}`);
    await markFailed(url);
    throw new Error('Fetch failed');
  }

  const parsed = parseSulekhaPage(html, url);
  if (!parsed || !parsed.business) {
    if (html.length < 500) {
      console.warn(`[Warn] Short HTML (${html.length} chars) - blocked?: ${url}`);
    } else {
      console.warn(`[Warn] No lead found on page (${html.length} chars): ${url}`);
    }
    await markDone(url);
    if (jobId) await queryWithRetry('UPDATE scraping_jobs SET processed_urls = processed_urls + 1 WHERE id = ?', [jobId]);
    return;
  }

  if (!parsed.mobile || parsed.mobile.trim() === '') {
    console.warn(`[Skip] No phone number for "${parsed.business}" on ${url}`);
    await markDone(url);
    if (jobId) await queryWithRetry('UPDATE scraping_jobs SET processed_urls = processed_urls + 1 WHERE id = ?', [jobId]);
    return;
  }

  console.log(`[Parse] Found: ${parsed.business} | Phone: ${parsed.mobile} | ${url}`);

  const lead = validateAndClean(parsed, jobId || 0, category);
  if (lead) {
    await saveLead(lead);
    console.log(`[Success] Saved lead: ${lead.business} (${parsed.mobile})`);
    if (jobId) {
      await queryWithRetry(
        'UPDATE scraping_jobs SET processed_urls = processed_urls + 1, leads_collected = leads_collected + 1 WHERE id = ?',
        [jobId]
      );
      if (await isLeadsLimitReached(jobId)) {
        console.log(`[Job ${jobId}] 🎉 Leads limit reached! Job COMPLETED.`);
        await queryWithRetry('UPDATE scraping_jobs SET status = ? WHERE id = ?', ['completed', jobId]);
        await flushLeads();
      }
    }
  } else {
    if (jobId) await queryWithRetry('UPDATE scraping_jobs SET processed_urls = processed_urls + 1 WHERE id = ?', [jobId]);
  }

  await markDone(url);
}, {
  connection: redis,
  concurrency: CONFIG.SCRAPER.concurrency,
});

const syncWorker = new Worker(CONFIG.QUEUES.sync, async () => {
  await syncToElasticsearch();
}, {
  connection: redis,
  concurrency: 1,
});

scrapeWorker.on('completed', async (job: Job) => {
  if (!job.data.jobId) return;
  const jobId = job.data.jobId;
  const [rows]: any = await queryWithRetry(
    'SELECT total_urls_estimate, processed_urls, status FROM scraping_jobs WHERE id = ?',
    [jobId]
  );
  if (rows.length > 0 && rows[0].status === 'running') {
    const { total_urls_estimate, processed_urls } = rows[0];
    // completion check: 95% or exact (to handle small mismatches)
    if (total_urls_estimate > 0 && (processed_urls >= total_urls_estimate || (processed_urls >= total_urls_estimate * 0.98 && total_urls_estimate > 20))) {
      await queryWithRetry('UPDATE scraping_jobs SET status = ? WHERE id = ?', ['completed', jobId]);
      await flushLeads();
      console.log(`[Job ${jobId}] Finished (Processed ${processed_urls}/${total_urls_estimate}). Job COMPLETED.`);
    }
  }
});
scrapeWorker.on('failed', async (job: Job | undefined, err: Error) => {
  if (!job?.data?.jobId) return;
  const jobId = job.data.jobId;
  await queryWithRetry('UPDATE scraping_jobs SET processed_urls = processed_urls + 1 WHERE id = ?', [jobId]);
});

setInterval(async () => {
  await syncQueue.add('esSync', {}, { removeOnComplete: true });
}, 5 * 60 * 1000);

setInterval(refreshProxyPool, 2 * 60 * 60 * 1000);

async function shutdown() {
  console.log('Shutting down gracefully...');
  await discoveryWorker.close();
  await scrapeWorker.close();
  await syncWorker.close();
  await flushLeads();
  await syncToElasticsearch();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

async function init() {
  // Clear ALL stale jobs on every worker restart - REMOVED for stability
  /*
  try {
    await discoveryQueue.obliterate({ force: true });
    await scrapeQueue.obliterate({ force: true });
    console.log('🧹 Cleared all stale queues.');
  } catch {}

  // Also clear Redis URL queue
  await redis.del('sulekha:url_queue');
  await redis.del('sulekha:done_urls');
  await redis.del('sulekha:claimed_urls');
  */

  // Mark any "running" jobs as "pending" so they can resume on restart
  await queryWithRetry('UPDATE scraping_jobs SET status = "pending" WHERE status = "running"');

  // Find and re-queue all pending jobs to ensure they are picked up
  const [pendingJobs]: any = await queryWithRetry(
    'SELECT id, keyword, location_filter, leads_limit FROM scraping_jobs WHERE status = "pending"'
  );
  for (const job of pendingJobs) {
    console.log(`[Resume] Queuing job ${job.id} ("${job.keyword}" in "${job.location_filter}")`);
    await discoveryQueue.add('discover', {
      jobId: job.id,
      keyword: job.keyword,
      location_filter: job.location_filter,
      leads_limit: job.leads_limit,
    }, { 
      jobId: `discovery-${job.id}`, // Deduplication: don't add if already in queue
      removeOnComplete: true 
    });
  }

  await initRobotsCheck();
  await refreshProxyPool();
  console.log('Worker is running and waiting for jobs...');
}
init();