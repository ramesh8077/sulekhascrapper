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
 * Also ensures existing tables have the correct columns.
 */
export async function createTableIfNotExists(): Promise<void> {
  // 1. Create sulekha_leads if not exists
  const sql = `
    CREATE TABLE IF NOT EXISTS sulekha_leads (
        id           BIGINT AUTO_INCREMENT PRIMARY KEY,
        mobile       VARCHAR(15),
        business     VARCHAR(500),
        pin_code     VARCHAR(10),
        address      TEXT,
        category     VARCHAR(300),
        rating       VARCHAR(10),
        reviews_count INT,
        is_verified  BOOLEAN DEFAULT FALSE,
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

  // 2. Ensure missing columns exist in sulekha_leads (Migration logic)
  try {
    const [columns]: [any[], any] = await pool.query('SHOW COLUMNS FROM sulekha_leads LIKE "is_verified"');
    if (columns.length === 0) {
      console.log('Adding missing column: is_verified to sulekha_leads...');
      await pool.query('ALTER TABLE sulekha_leads ADD COLUMN is_verified BOOLEAN DEFAULT FALSE AFTER reviews_count');
    }
  } catch (err) {
    console.warn('⚠️ Could not check/add is_verified column:', (err as Error).message);
  }

  // 3. Create scraping_jobs if not exists
  const jobsSql = `
    CREATE TABLE IF NOT EXISTS scraping_jobs (
        id           BIGINT AUTO_INCREMENT PRIMARY KEY,
        campaign_name VARCHAR(255),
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

  // 4. Migration for scraping_jobs - add campaign_name if missing
  try {
    const [columns]: [any[], any] = await pool.query('SHOW COLUMNS FROM scraping_jobs LIKE "campaign_name"');
    if (columns.length === 0) {
      console.log('Adding missing column: campaign_name to scraping_jobs...');
      await pool.query('ALTER TABLE scraping_jobs ADD COLUMN campaign_name VARCHAR(255) AFTER id');
    }
  } catch (err) {
    console.warn('⚠️ Could not check/add campaign_name column:', (err as Error).message);
  }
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

  const keys = ['mobile', 'business', 'pin_code', 'address', 'category', 'rating', 'reviews_count', 'is_verified', 'source_url', 'job_id', 'unique_key'];
  const values = leadsToInsert.map(l => [
    l.mobile, l.business, l.pin_code, l.address, l.category, l.rating, l.reviews_count, l.is_verified ? 1 : 0, l.source_url, l.job_id, l.unique_key
  ]);

  const sql = `
    INSERT INTO sulekha_leads (${keys.join(', ')}) 
    VALUES ?
    ON DUPLICATE KEY UPDATE 
      rating = VALUES(rating),
      reviews_count = VALUES(reviews_count),
      is_verified = VALUES(is_verified),
      category = VALUES(category),
      address = VALUES(address),
      scraped_at = CURRENT_TIMESTAMP
  `;
  
  try {
    await pool.query(sql, [values]);
    console.log(`✅ Bulk upsert complete.`);
  } catch (error) {
    console.error('❌ Bulk upsert failed:', error);
  }
}
