import { Worker, Job } from 'bullmq';
import { redis } from '../lib/redisClient';
import { pool } from '../lib/mysqlPool';
import { fetchWithPlaywright } from './fetcher';
import { parseSulekhaPage } from './parser';
import { validateAndClean } from './validator';
import { saveLead, flushLeads } from './storage';
import { claimUrl, markDone, markFailed } from './urlQueue';
import { getSmartDelay, rotateTorCircuit, refreshProxyPool, getProxy } from './antiBot';
import { initRobotsCheck, isAllowed } from './robots';
import { syncToElasticsearch } from './esSync';
import { discoverUrls } from './discovery';
import { startScraping, syncQueue } from '../lib/bullmqQueues';
import { CONFIG } from '../config';

console.log('--------------------------------------------------');
console.log('🚀 [WORKER] Starting Scraping Engine v1.1');
console.log(`📡 [WORKER] Target DB: ${CONFIG.DB.host}`);
console.log('--------------------------------------------------');

/**
 * [SC] BullMQ Worker entry point.
 * Orchestrates the entire scraping flow for each URL.
 */

let requestCount = 0;

/**
 * Main worker for scraping URLs.
 */

// Worker for Discovering URLs
const discoveryWorker = new Worker(CONFIG.QUEUES.discovery, async (job: Job) => {
  const { jobId, keyword, location_filter, limit } = job.data;
  console.log(`[Discovery Worker] Starting discovery for "${keyword}" in "${location_filter}" (jobId=${jobId})`);
  
  try {
    // Update job status to 'running'
    await pool.query('UPDATE scraping_jobs SET status = ? WHERE id = ?', ['running', jobId]);

    const foundCount = await discoverUrls(keyword, location_filter, limit);
    console.log(`[Discovery Worker] Successfully discovered ${foundCount} URLs.`);
    
    // Update total_urls_estimate in DB with actual found count
    await pool.query('UPDATE scraping_jobs SET total_urls_estimate = ? WHERE id = ?', [foundCount, jobId]);

    // Auto-start scraping process after discovery, passing jobId
    await startScraping(jobId);
  } catch (error) {
    console.error(`[Discovery Worker] Failed:`, error);
    await pool.query('UPDATE scraping_jobs SET status = ? WHERE id = ?', ['failed', jobId]);
  }
}, {
  connection: redis,
  concurrency: 1,
});

const scrapeWorker = new Worker(CONFIG.QUEUES.scrape, async (job: Job) => {
  const { url, jobId } = job.data;
  console.log(`[Job ${job.id}] Processing: ${url}`);

  // 1. Check robots.txt
  if (!isAllowed(url)) {
    console.warn(`[Skip] Disallowed by robots.txt: ${url}`);
    await markDone(url);
    return;
  }

  // 2. Claim URL
  const claimed = await claimUrl(url);
  if (!claimed) return;

  // 3. Smart Delay & Anti-Bot
  await getSmartDelay(requestCount);
  requestCount++;

  // Rotate Tor every 50 requests
  if (requestCount % 50 === 0) {
    await rotateTorCircuit();
  }

  // 4. Fetch Page
  const proxy = getProxy();
  const html = await fetchWithPlaywright(url, proxy || undefined);

  if (!html) {
    console.error(`[Fail] Could not fetch: ${url}`);
    await markFailed(url);
    throw new Error('Fetch failed');
  }

  // 5. Parse content
  const parsed = parseSulekhaPage(html, url);
  if (!parsed || !parsed.business) {
    if (html.length < 500) {
      console.warn(`[Warn] Short HTML content retrieved (${html.length} chars) - blocked or captch?: ${url}`);
    } else {
      console.warn(`[Warn] No lead found on page (HTML length: ${html.length}): ${url}`);
    }
    await markDone(url); // Done but no data
    // Still count processed URL
    if (jobId) await pool.query('UPDATE scraping_jobs SET processed_urls = processed_urls + 1 WHERE id = ?', [jobId]);
    return;
  }
  console.log(`[Parse] Found business: ${parsed.business} on ${url}`);

  // 6. Validate & Store
  const lead = validateAndClean(parsed, jobId || 0);
  if (lead) {
    await saveLead(lead);
    console.log(`[Success] Saved lead: ${lead.business}`);
    // Increment both processed_urls and leads_collected
    if (jobId) await pool.query(
      'UPDATE scraping_jobs SET processed_urls = processed_urls + 1, leads_collected = leads_collected + 1 WHERE id = ?',
      [jobId]
    );
  } else {
    if (jobId) await pool.query('UPDATE scraping_jobs SET processed_urls = processed_urls + 1 WHERE id = ?', [jobId]);
  }

  await markDone(url);
}, {
  connection: redis,
  concurrency: CONFIG.SCRAPER.concurrency,
});

/**
 * Worker for synchronizing MySQL to Elasticsearch.
 */
const syncWorker = new Worker(CONFIG.QUEUES.sync, async () => {
  await syncToElasticsearch();
}, {
  connection: redis,
  concurrency: 1,
});

// Listen for individual job completions and mark the job as 'completed' when all are done
scrapeWorker.on('completed', async (job: Job) => {
  if (!job.data.jobId) return;
  const jobId = job.data.jobId;
  // Check if there are more pending jobs for this jobId
  const [rows]: any = await pool.query(
    'SELECT total_urls_estimate, processed_urls FROM scraping_jobs WHERE id = ?',
    [jobId]
  );
  if (rows.length > 0) {
    const { total_urls_estimate, processed_urls } = rows[0];
    if (processed_urls >= total_urls_estimate) {
      await pool.query('UPDATE scraping_jobs SET status = ? WHERE id = ?', ['completed', jobId]);
      await flushLeads(); // Force flush remaining leads
      console.log(`[Job ${jobId}] All URLs processed. Job marked as COMPLETED.`);
    }
  }
});

// Scheduler for periodic tasks
setInterval(async () => {
  await syncQueue.add('esSync', {}, { removeOnComplete: true });
}, 5 * 60 * 1000); // Every 5 minutes

// Refresh proxy pool every 2 hours
setInterval(refreshProxyPool, 2 * 60 * 60 * 1000);

// Graceful shutdown [GRACEFUL SHUTDOWN]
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

// Initializations
async function init() {
  await initRobotsCheck();
  await refreshProxyPool();
  console.log('Worker is running and waiting for jobs...');
}

init();
