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
 * Test the pool connection.
 * @returns Promise<void>
 */
export async function testConnection(): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}
