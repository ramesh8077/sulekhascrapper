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
import { isJobActive } from './utils';

console.log('--------------------------------------------------');
console.log('🚀 [WORKER] Starting Scraping Engine v2.0 (Sequential)');
console.log(`📡 [WORKER] Target DB: ${CONFIG.DB.host}`);
console.log('--------------------------------------------------');

let requestCount = 0;
let currentJobId: number | null = null;

// ─── Scrape Worker — processes individual profile URLs ───
const scrapeWorker = new Worker(CONFIG.QUEUES.scrape, async (job: Job) => {
  const { url, jobId, category } = job.data;
  console.log(`[Scrape] Processing: ${url} (Category: ${category || 'N/A'})`);

  if (jobId && !await isJobActive(jobId)) {
    console.log(`[Scrape] Job ${jobId} is no longer active. Skipping.`);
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

  console.log(`[Parse] Found: ${parsed.business} | Phone: ${parsed.mobile} | Rating: ${parsed.rating || 'N/A'} | Reviews: ${parsed.reviews_count ?? 'N/A'} | ${url}`);

  const lead = validateAndClean(parsed, jobId || 0, category);
  if (lead) {
    await saveLead(lead);
    console.log(`[Success] Saved lead: ${lead.business} (${parsed.mobile})`);
    if (jobId) {
      await queryWithRetry(
        'UPDATE scraping_jobs SET processed_urls = processed_urls + 1, leads_collected = leads_collected + 1 WHERE id = ?',
        [jobId]
      );
    }
  } else {
    if (jobId) await queryWithRetry('UPDATE scraping_jobs SET processed_urls = processed_urls + 1 WHERE id = ?', [jobId]);
  }

  await markDone(url);
}, {
  connection: redis,
  concurrency: CONFIG.SCRAPER.concurrency,
});

// ─── Sync Worker — ES sync ───
const syncWorker = new Worker(CONFIG.QUEUES.sync, async () => {
  await syncToElasticsearch();
}, {
  connection: redis,
  concurrency: 1,
});

// ─── ES Sync interval ───
setInterval(async () => {
  await syncQueue.add('esSync', {}, { removeOnComplete: true });
}, 5 * 60 * 1000);

setInterval(refreshProxyPool, 2 * 60 * 60 * 1000);

// ═══════════════════════════════════════════════════════════
// ─── SEQUENTIAL JOB CONTROLLER ───
// Only ONE job runs at a time. Polls DB for pending jobs.
// ═══════════════════════════════════════════════════════════

/**
 * Process a single job: discovery → scraping → completion.
 */
async function processJob(jobId: number, keyword: string, locationFilter: string, leadsLimit: number): Promise<void> {
  currentJobId = jobId;
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`[Controller] ▶ Starting Job #${jobId}: "${keyword}" in "${locationFilter}" (limit: ${leadsLimit})`);
  console.log(`${'═'.repeat(60)}\n`);

  try {
    // Mark as running
    await queryWithRetry('UPDATE scraping_jobs SET status = ? WHERE id = ?', ['running', jobId]);

    // Phase 1: Discovery
    console.log(`[Job ${jobId}] Phase 1: Discovering URLs...`);
    const foundCount = await discoverUrls(keyword, locationFilter, leadsLimit, jobId);
    console.log(`[Job ${jobId}] Discovery complete: ${foundCount} URLs found.`);

    await queryWithRetry('UPDATE scraping_jobs SET total_urls_estimate = ? WHERE id = ?', [foundCount, jobId]);

    if (foundCount === 0) {
      await queryWithRetry('UPDATE scraping_jobs SET status = ? WHERE id = ?', ['completed', jobId]);
      console.log(`[Job ${jobId}] No profiles found. Job COMPLETED (0 URLs).`);
      currentJobId = null;
      return;
    }

    // Phase 2: Queue URLs for scraping
    console.log(`[Job ${jobId}] Phase 2: Scraping ${foundCount} URLs...`);
    await startScraping(jobId, keyword);

    // Phase 3: Wait for scraping to finish
    await waitForJobCompletion(jobId, foundCount);

  } catch (error) {
    console.error(`[Job ${jobId}] ❌ FAILED:`, (error as Error).message);
    await queryWithRetry('UPDATE scraping_jobs SET status = ? WHERE id = ?', ['failed', jobId]);
  } finally {
    // Always flush remaining leads
    await flushLeads();
    currentJobId = null;
  }
}

/**
 * Wait for all scrape queue jobs to finish for a given jobId.
 * Actively retries failed/stuck URLs instead of just waiting.
 */
async function waitForJobCompletion(jobId: number, totalUrls: number): Promise<void> {
  let lastProcessed = 0;
  let staleSince = Date.now();
  let retryAttempts = 0;
  const MAX_RETRY_ATTEMPTS = 3;
  const STALE_TIMEOUT_MS = 2 * 60 * 1000; // 2 minutes no progress → done
  const RETRY_AFTER_MS = 30_000; // After 30s of no progress, try to retry
  const POLL_INTERVAL_MS = 10_000;

  while (true) {
    await new Promise(r => setTimeout(r, POLL_INTERVAL_MS));

    // Check if job is still active (not cancelled/deleted)
    if (!await isJobActive(jobId)) {
      console.log(`[Job ${jobId}] Job is no longer active. Finishing.`);
      break;
    }

    // Get current progress from DB
    const [rows]: any = await queryWithRetry(
      'SELECT processed_urls, leads_collected, status FROM scraping_jobs WHERE id = ?',
      [jobId]
    );
    if (rows.length === 0) break;

    const { processed_urls, leads_collected, status } = rows[0];
    if (status !== 'running') break;

    // Check BullMQ queue state
    const queueWaiting = await scrapeQueue.getWaitingCount();
    const queueActive = await scrapeQueue.getActiveCount();
    const queueFailed = await scrapeQueue.getFailedCount();
    const urlQueueLen = await redis.llen('sulekha:url_queue');

    console.log(`[Job ${jobId}] Progress: ${processed_urls}/${totalUrls} URLs | ${leads_collected} leads | Queue: ${queueWaiting} waiting, ${queueActive} active, ${queueFailed} failed, ${urlQueueLen} in Redis`);

    // ── ACTIVE RETRY 1: Push any remaining Redis URLs to BullMQ ──
    if (urlQueueLen > 0) {
      console.log(`[Job ${jobId}] 📥 Pushing ${urlQueueLen} Redis URLs to BullMQ...`);
      await startScraping(jobId);
    }

    // ── ACTIVE RETRY 2: Retry failed BullMQ jobs ──
    if (queueFailed > 0 && retryAttempts < MAX_RETRY_ATTEMPTS) {
      console.log(`[Job ${jobId}] 🔄 Retrying ${queueFailed} failed jobs (attempt ${retryAttempts + 1}/${MAX_RETRY_ATTEMPTS})...`);
      try {
        const failedJobs = await scrapeQueue.getFailed(0, 100);
        for (const fJob of failedJobs) {
          await fJob.retry();
        }
        retryAttempts++;
        staleSince = Date.now(); // Reset stale timer since we're actively retrying
      } catch (e) {
        console.warn(`[Job ${jobId}] Failed to retry jobs:`, (e as Error).message);
      }
    }

    // ── ACTIVE RETRY 3: If nothing in queue but URLs not all processed, re-push ──
    if (queueWaiting === 0 && queueActive === 0 && urlQueueLen === 0 && processed_urls < totalUrls) {
      const timeSinceProgress = Date.now() - staleSince;
      if (timeSinceProgress > RETRY_AFTER_MS && retryAttempts < MAX_RETRY_ATTEMPTS) {
        console.log(`[Job ${jobId}] ⚠️ Queue empty but only ${processed_urls}/${totalUrls} processed. Re-triggering scraping...`);
        await startScraping(jobId);
        retryAttempts++;
        staleSince = Date.now();
      }
    }

    // Progress check
    if (processed_urls > lastProcessed) {
      lastProcessed = processed_urls;
      staleSince = Date.now();
      retryAttempts = 0; // Reset retry counter on progress
    }

    // Completion conditions
    const allProcessed = totalUrls > 0 && processed_urls >= totalUrls;
    const queueEmpty = queueWaiting === 0 && queueActive === 0 && urlQueueLen === 0 && queueFailed === 0;
    const isStale = (Date.now() - staleSince) > STALE_TIMEOUT_MS;

    if (allProcessed || (queueEmpty && processed_urls > 0) || isStale) {
      if (isStale && !allProcessed) {
        console.warn(`[Job ${jobId}] ⚠️ No progress for 2 minutes after ${MAX_RETRY_ATTEMPTS} retries. Force completing.`);
      }

      await flushLeads();
      await queryWithRetry('UPDATE scraping_jobs SET status = ? WHERE id = ?', ['completed', jobId]);

      // Clean up any remaining failed jobs
      if (queueFailed > 0) {
        try {
          const failedJobs = await scrapeQueue.getFailed(0, 500);
          for (const fJob of failedJobs) await fJob.remove();
        } catch {}
      }

      // Re-fetch final stats
      const [finalRows]: any = await queryWithRetry(
        'SELECT processed_urls, leads_collected FROM scraping_jobs WHERE id = ?',
        [jobId]
      );
      const final = finalRows[0] || {};
      console.log(`[Job ${jobId}] ✅ COMPLETED — Processed: ${final.processed_urls}/${totalUrls} | Leads: ${final.leads_collected}`);
      break;
    }
  }
}


/**
 * The main Job Controller loop.
 * Picks the OLDEST pending job and processes it sequentially.
 */
async function jobController(): Promise<void> {
  console.log('[Controller] Sequential Job Controller started. Polling for pending jobs...');

  while (true) {
    try {
      // Check if there's already a running job (from a previous crash)
      const [runningJobs]: any = await queryWithRetry(
        'SELECT id, keyword, location_filter, leads_limit FROM scraping_jobs WHERE status = "running" ORDER BY id ASC LIMIT 1'
      );

      if (runningJobs.length > 0) {
        const job = runningJobs[0];
        console.log(`[Controller] Found running job #${job.id} from previous session. Resuming...`);

        // Check if it's actually making progress or stuck
        const totalUrls = await queryWithRetry('SELECT total_urls_estimate FROM scraping_jobs WHERE id = ?', [job.id]);
        const total = totalUrls[0]?.[0]?.total_urls_estimate || 0;

        if (total > 0) {
          // Resume waiting for completion
          currentJobId = job.id;
          await startScraping(job.id, job.keyword);
          await waitForJobCompletion(job.id, total);
          currentJobId = null;
        } else {
          // Discovery didn't finish — restart the job
          await processJob(job.id, job.keyword, job.location_filter, job.leads_limit || 100);
        }
        continue; // Re-check immediately
      }

      // Pick the oldest pending job
      const [pendingJobs]: any = await queryWithRetry(
        'SELECT id, keyword, location_filter, leads_limit FROM scraping_jobs WHERE status = "pending" ORDER BY id ASC LIMIT 1'
      );

      if (pendingJobs.length > 0) {
        const job = pendingJobs[0];
        await processJob(job.id, job.keyword, job.location_filter, job.leads_limit || 100);
        continue; // Re-check immediately for next pending job
      }

    } catch (error) {
      console.error('[Controller] Error in job controller loop:', (error as Error).message);
    }

    // No pending jobs — wait 10 seconds before checking again
    await new Promise(r => setTimeout(r, 10_000));
  }
}

// ─── Graceful Shutdown ───
async function shutdown() {
  console.log('\nShutting down gracefully...');
  await scrapeWorker.close();
  await syncWorker.close();
  await flushLeads();
  await syncToElasticsearch();

  // Keep current job as 'running' — on restart, init() will see it and preserve queues
  if (currentJobId) {
    console.log(`[Shutdown] Job #${currentJobId} stays as 'running'. Queues preserved for resume.`);
  }

  process.exit(0);
}


process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// ─── Initialization ───
async function init() {
  console.log('[Init] Initializing worker...');

  // Check if there's a running job from a previous session
  const [runningCheck]: any = await queryWithRetry(
    'SELECT COUNT(*) as count FROM scraping_jobs WHERE status = "running"'
  );
  const hasRunningJob = runningCheck[0]?.count > 0;

  if (hasRunningJob) {
    // Keep queues intact — running job's URLs are still in there
    console.log('[Init] ⚠️ Running job found — preserving existing queues for resume.');
    // Only clear stale claim locks (expired ones)
    const claimKeys = await redis.keys('sulekha:claim:*');
    if (claimKeys.length > 0) {
      await redis.del(...claimKeys);
      console.log(`[Init] 🧹 Cleared ${claimKeys.length} stale claim locks.`);
    }
  } else {
    // No running job — safe to clean everything
    try {
      await discoveryQueue.obliterate({ force: true });
      await scrapeQueue.obliterate({ force: true });
      console.log('[Init] 🧹 Cleared stale BullMQ queues.');
    } catch {}

    await redis.del('sulekha:url_queue');
    await redis.del('sulekha:done_urls');
    await redis.del('sulekha:claimed_urls');
    console.log('[Init] 🧹 Cleared Redis URL queues.');
  }

  await initRobotsCheck();
  await refreshProxyPool();

  console.log('[Init] ✅ Initialization complete.');
  console.log('[Init] Starting Job Controller...\n');

  // Start the sequential job controller
  jobController();
}


init();