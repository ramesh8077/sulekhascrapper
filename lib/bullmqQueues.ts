import { Queue, Worker, Job } from 'bullmq';
import { redis } from './redisClient';
import { CONFIG } from '../config';
import { pool } from './mysqlPool';
/**
 * BullMQ Queue instances.
 */
export const discoveryQueue = new Queue(CONFIG.QUEUES.discovery, { connection: redis });
export const scrapeQueue = new Queue(CONFIG.QUEUES.scrape, { connection: redis });
export const syncQueue = new Queue(CONFIG.QUEUES.sync, { connection: redis });
export const retryQueue = new Queue(CONFIG.QUEUES.retry, { connection: redis });

/**
 * Adds all URLs from the Redis queue to BullMQ for processing.
 * This starts the actual scraping process.
 */
export async function startScraping(jobId?: number, category?: string) {
  const queueLength = await redis.llen('sulekha:url_queue');
  
  // Skip if nothing to process
  if (queueLength === 0) return;
   let jobCategory = category;
  if (!jobCategory && jobId) {
    const [rows]: any = await pool.query('SELECT keyword FROM scraping_jobs WHERE id = ?', [jobId]);
    if (rows.length > 0) jobCategory = rows[0].keyword;
  }
  
  console.log(`Adding ${queueLength} URLs to ${CONFIG.QUEUES.scrape} for jobId=${jobId}...`);

  for (let i = 0; i < queueLength; i++) {
    const entry = await redis.lpop('sulekha:url_queue');
    if (entry) {
      // Parse url|category if present
      const [url, entryCategory] = entry.split('|');
      const finalCategory = entryCategory || jobCategory;

      await scrapeQueue.add('scrapeJob', { url, jobId, category: finalCategory }, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 30000 },
        removeOnComplete: true,
        removeOnFail: false,
      });
    }
  }
  console.log(`✅ ${queueLength} URLs queued in BullMQ.`);
}
