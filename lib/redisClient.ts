import Redis from 'ioredis';
import { CONFIG } from '../config';

/**
 * Exports a singleton ioredis client.
 */
export const redis = new Redis({
  host: CONFIG.REDIS.host,
  port: CONFIG.REDIS.port,
  username: CONFIG.REDIS.username,
  password: CONFIG.REDIS.password,
  maxRetriesPerRequest: null,
  retryStrategy(times) {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
});

let hasLoggedRedisError = false;
redis.on('error', (err) => {
  if (!hasLoggedRedisError) {
    hasLoggedRedisError = true;
    console.error(
      'Redis Client Error:',
      err.message,
      '\n→ Start Redis with: docker compose up -d redis   (or: sudo service redis-server start)'
    );
  }
});
