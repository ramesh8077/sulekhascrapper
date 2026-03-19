import fs from 'fs';
import readline from 'readline';
import { redis } from '../lib/redisClient';
import { CONFIG } from '../config';

/**
 * Manages the URL queue in Redis.
 * [C2] Uses stream and batching to avoid RAM overflow.
 */

/**
 * Reads urls.txt and loads new URLs into Redis LIST.
 * [C2] Stream batch 1000. [C3] Crash-safe using done_urls SET.
 */
export async function loadUrlsToRedis(filepath: string): Promise<void> {
  if (!fs.existsSync(filepath)) {
    console.error(`File ${filepath} not found.`);
    return;
  }

  const fileStream = fs.createReadStream(filepath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let count = 0;
  let skipped = 0;
  let batch: string[] = [];

  console.log(`Loading URLs from ${filepath} into Redis...`);

  for await (const line of rl) {
    const url = line.trim();
    if (!url || !url.includes('sulekha.com')) {
      skipped++;
      continue;
    }

    // Check if already done
    const isDone = await redis.sismember('sulekha:done_urls', url);
    if (isDone) {
      skipped++;
      continue;
    }

    batch.push(url);

    if (batch.length >= CONFIG.SCRAPER.urlBatchSize) {
      await redis.rpush('sulekha:url_queue', ...batch);
      count += batch.length;
      batch = [];
      console.log(`Loaded ${count} URLs...`);
    }
  }

  if (batch.length > 0) {
    await redis.rpush('sulekha:url_queue', ...batch);
    count += batch.length;
  }

  // Set total URLs in progress hash
  await redis.hset('sulekha:progress', 'total', count + (await redis.scard('sulekha:done_urls')));
  
  console.log(`✅ Finished loading URLs. Total: ${count}, Skipped: ${skipped}`);
}

/**
 * Adds a list of URLs to the Redis queue.
 * [C2] Batched inserts. [C3] Checks done_urls for resume capability.
 */
export async function addUrlsToQueue(urls: string[], force: boolean = false, category?: string): Promise<number> {
  const batchSize = CONFIG.SCRAPER.urlBatchSize;
  let addedCount = 0;
  let batch: string[] = [];

  for (const url of urls) {
    // When force=true (new job), skip the done_urls check so fresh jobs always get all URLs
    if (!force) {
      const isDone = await redis.sismember('sulekha:done_urls', url);
      if (isDone) continue;
    } else {
      // Remove from done_urls so it can be claimed again
      await redis.srem('sulekha:done_urls', url);
      await redis.del(`sulekha:claim:${url}`);
    }

    // Store as url|category if category is provided
    const entry = category ? `${url}|${category}` : url;
    batch.push(entry);

    if (batch.length >= batchSize) {
      await redis.rpush('sulekha:url_queue', ...batch);
      addedCount += batch.length;
      batch = [];
    }
  }

  if (batch.length > 0) {
    await redis.rpush('sulekha:url_queue', ...batch);
    addedCount += batch.length;
  }

  // Update total progress
  if (addedCount > 0) {
    await redis.hincrby('sulekha:progress', 'total', addedCount);
  }

  return addedCount;
}

/**
 * Claims a URL atomically using Redis SET NX.
 * [BQ-3] Claim URL atomically with Redis SET NX.
 */
export async function claimUrl(url: string): Promise<boolean> {
  const result = await redis.set(`sulekha:claim:${url}`, '1', 'EX', 300, 'NX');
  return result === 'OK';
}

/**
 * Marks a URL as completed in Redis.
 * [SC-1] sadd to done_urls SET.
 */
export async function markDone(url: string): Promise<void> {
  await redis.sadd('sulekha:done_urls', url);
  await redis.hincrby('sulekha:progress', 'done', 1);
  await redis.del(`sulekha:claim:${url}`);
}

/**
 * Marks a URL as failed in Redis.
 * [SC-1] rpush to failed_urls LIST.
 */
export async function markFailed(url: string): Promise<void> {
  await redis.rpush('sulekha:failed_urls', url);
  await redis.hincrby('sulekha:progress', 'failed', 1);
  await redis.del(`sulekha:claim:${url}`);
}

/**
 * Gets real-time progress for dashboard.
 */
export async function getProgress(): Promise<{ total: number, done: number, failed: number }> {
  const data = await redis.hgetall('sulekha:progress');
  return {
    total: parseInt(data.total || '0'),
    done: parseInt(data.done || '0'),
    failed: parseInt(data.failed || '0'),
  };
}
