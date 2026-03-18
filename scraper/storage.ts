import { pool } from '../lib/mysqlPool';
import { SulekhaLead } from '../types';
import { CONFIG } from '../config';

/**
 * [SC-7] MySQL Storage with batching.
 */

let pendingLeads: SulekhaLead[] = [];
let flushTimer: NodeJS.Timeout | null = null;

/**
 * Creates the necessary MySQL tables if they don't exist.
 */
export async function createTableIfNotExists(): Promise<void> {
  const sql = `
    CREATE TABLE IF NOT EXISTS sulekha_leads (
        id           BIGINT AUTO_INCREMENT PRIMARY KEY,
        mobile       VARCHAR(15),
        business     VARCHAR(500),
        pin_code     VARCHAR(10),
        address      TEXT,
        category     VARCHAR(300),
        source_url   VARCHAR(1000),
        job_id       BIGINT,
        scraped_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
        unique_key   VARCHAR(64) NOT NULL,
        UNIQUE KEY   uq_unique_key (unique_key),
        INDEX        idx_mobile   (mobile),
        INDEX        idx_pin      (pin_code),
        INDEX        idx_category (category),
        INDEX        idx_job      (job_id),
        INDEX        idx_scraped  (scraped_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `;
  await pool.query(sql);

  const jobsSql = `
    CREATE TABLE IF NOT EXISTS scraping_jobs (
        id           BIGINT AUTO_INCREMENT PRIMARY KEY,
        keyword      VARCHAR(255),
        location_filter VARCHAR(255),
        total_urls_estimate INT,
        status       ENUM('pending', 'running', 'completed', 'cancelled', 'failed') DEFAULT 'pending',
        processed_urls INT DEFAULT 0,
        leads_collected INT DEFAULT 0,
        created_at   DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;
  await pool.query(jobsSql);
}

/**
 * Adds a lead to the batch and flushes if necessary.
 */
export async function saveLead(lead: SulekhaLead): Promise<void> {
  pendingLeads.push(lead);

  if (pendingLeads.length >= CONFIG.SCRAPER.batchSize) {
    await flushLeads();
  } else if (!flushTimer) {
    flushTimer = setTimeout(flushLeads, CONFIG.SCRAPER.flushIntervalMs);
  }
}

/**
 * [C5] Bulk insert batch of leads into MySQL.
 */
export async function flushLeads(): Promise<void> {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }

  if (pendingLeads.length === 0) return;

  const leadsToInsert = [...pendingLeads];
  pendingLeads = [];

  console.log(`Bulk inserting ${leadsToInsert.length} leads into MySQL...`);

  const keys = ['mobile', 'business', 'pin_code', 'address', 'category', 'source_url', 'job_id', 'unique_key'];
  const values = leadsToInsert.map(l => [
    l.mobile, l.business, l.pin_code, l.address, l.category, l.source_url, l.job_id, l.unique_key
  ]);

  const sql = `INSERT IGNORE INTO sulekha_leads (${keys.join(', ')}) VALUES ?`;
  
  try {
    await pool.query(sql, [values]);
    console.log(`✅ Bulk insert complete.`);
  } catch (error) {
    console.error('❌ Bulk insert failed:', error);
  }
}
