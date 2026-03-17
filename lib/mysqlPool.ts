import mysql from 'mysql2/promise';
import { CONFIG } from '../config';

/**
 * Creates and exports a MySQL connection pool using mysql2/promise.
 * Configuration is pulled from central CONFIG.
 */
export const pool = mysql.createPool(CONFIG.DB);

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
