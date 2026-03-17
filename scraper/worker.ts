import { Worker, Job } from 'bullmq';
import { redis } from '../lib/redisClient';
import { fetchWithPlaywright } from './fetcher';
import { parseSulekhaPage } from './parser';
import { validateAndClean } from './validator';
import { saveLead, flushLeads } from './storage';
import { claimUrl, markDone, markFailed } from './urlQueue';
import { getSmartDelay, rotateTorCircuit, refreshProxyPool, getProxy } from './antiBot';
import { initRobotsCheck, isAllowed } from './robots';
import { syncToElasticsearch } from './esSync';
import { CONFIG } from '../config';

/**
 * [SC] BullMQ Worker entry point.
 * Orchestrates the entire scraping flow for each URL.
 */

let requestCount = 0;

/**
 * Main worker for scraping URLs.
 */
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
    console.warn(`[Warn] No lead found on page: ${url}`);
    await markDone(url); // Done but no data
    return;
  }

  // 6. Validate & Store
  const lead = validateAndClean(parsed, jobId || 0);
  if (lead) {
    await saveLead(lead);
    console.log(`[Success] Saved lead: ${lead.business}`);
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

// Scheduler for periodic tasks
setInterval(async () => {
  await syncQueue.add('esSync', {}, { removeOnComplete: true });
}, 5 * 60 * 1000); // Every 5 minutes

// Refresh proxy pool every 2 hours
setInterval(refreshProxyPool, 2 * 60 * 60 * 1000);

// Graceful shutdown [GRACEFUL SHUTDOWN]
async function shutdown() {
  console.log('Shutting down gracefully...');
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
