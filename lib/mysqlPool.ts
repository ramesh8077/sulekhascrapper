import mysql from 'mysql2/promise';
import { CONFIG } from '../config';

/**
 * Creates and exports a MySQL connection pool using mysql2/promise.
 * Configuration is pulled from central CONFIG.
 * Uses globalThis caching to prevent connection leaks in Next.js development.
 */
const poolSingleton = () => {
  return mysql.createPool(CONFIG.DB);
};

declare global {
  var mysqlPool: undefined | ReturnType<typeof poolSingleton>;
}

export const pool = globalThis.mysqlPool ?? poolSingleton();

if (process.env.NODE_ENV !== 'production') globalThis.mysqlPool = pool;

/**
 * Execute a query with automatic retries for connection resets.
 */
export async function queryWithRetry(sql: string, params: any[] = [], retries = 5): Promise<any> {
  let lastError: any;
  for (let i = 0; i < retries; i++) {
    try {
      return await pool.query(sql, params);
    } catch (err: any) {
      lastError = err;
      const isTransient = err.code === 'ECONNRESET' || 
                          err.code === 'PROTOCOL_CONNECTION_LOST' || 
                          err.code === 'ETIMEDOUT' ||
                          err.code === 'ER_CON_COUNT_ERROR'; // Connection count exceeded

      if (isTransient) {
        console.warn(`[DB-RETRY] Query failed (${err.code}), attempt ${i + 1}/${retries}...`);
        // Wait exponentially: 1s, 2s, 4s, 8s... up to 10s
        const waitTime = Math.min(10000, 1000 * Math.pow(2, i));
        await new Promise(r => setTimeout(r, waitTime));
        continue;
      }
      throw err; // Not a transient connection error
    }
  }
  console.error(`[DB-FATAL] Query failed after ${retries} attempts. Last error: ${lastError.code}`);
  throw lastError;
}

/**
 * Test the pool connection.
 */
export async function testConnection(): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}
