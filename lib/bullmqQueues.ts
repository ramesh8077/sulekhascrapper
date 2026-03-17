import { Queue, Worker, Job } from 'bullmq';
import { redis } from './redisClient';
import { CONFIG } from '../config';

/**
 * BullMQ Queue instances.
 */
export const scrapeQueue = new Queue(CONFIG.QUEUES.scrape, { connection: redis });
export const syncQueue = new Queue(CONFIG.QUEUES.sync, { connection: redis });
export const retryQueue = new Queue(CONFIG.QUEUES.retry, { connection: redis });

/**
 * Adds all URLs from the Redis queue to BullMQ for processing.
 * This starts the actual scraping process.
 */
export async function startScraping() {
  const queueLength = await redis.llen('sulekha:url_queue');
  console.log(`Adding ${queueLength} URLs to ${CONFIG.QUEUES.scrape}...`);

  // We add URLs one by one to BullMQ to leverage its job management
  for (let i = 0; i < queueLength; i++) {
    const url = await redis.lpop('sulekha:url_queue');
    if (url) {
      await scrapeQueue.add('scrapeJob', { url }, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 30000 },
        removeOnComplete: true,
        removeOnFail: false,
      });
    }
  }
  console.log('✅ All URLs queued in BullMQ.');
}
