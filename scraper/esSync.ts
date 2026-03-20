import { esClient } from '../lib/esClient';
import { pool } from '../lib/mysqlPool';
import { redis } from '../lib/redisClient';
import { CONFIG } from '../config';

/**
 * [ES-4] MySQL to Elasticsearch Synchronization Worker.
 */

/**
 * Syncs new leads from MySQL to Elasticsearch.
 */
export async function syncToElasticsearch(): Promise<void> {
  try {
    const lastSyncStr = await redis.get('sulekha:es_last_sync');
    const lastSync = lastSyncStr || '1970-01-01 00:00:00';

    console.log(`Syncing leads since ${lastSync}...`);

    // Fetch new leads from MySQL
    const [rows]: [any[], any] = await pool.query(
      'SELECT * FROM sulekha_leads WHERE scraped_at > ? ORDER BY scraped_at ASC LIMIT 5000',
      [lastSync]
    );

    if (rows.length === 0) {
      console.log('No new leads to sync.');
      return;
    }

    const operations = rows.flatMap(doc => [
      { index: { _index: CONFIG.ES.index, _id: doc.unique_key } },
      {
        mysql_id: doc.id,
        unique_key: doc.unique_key,
        mobile: doc.mobile,
        business: doc.business,
        pin_code: doc.pin_code,
        address: doc.address,
        category: doc.category,
        rating: doc.rating ?? null,
        reviews_count: Number(doc.reviews_count || 0),
        source_url: doc.source_url,
        scraped_at: doc.scraped_at,
      }
    ]);

    const bulkResponse = await esClient.bulk({ refresh: true, operations });

    if (bulkResponse.errors) {
      console.error('ES Bulk sync encountered errors.');
    } else {
      const latestScrapedAt = rows[rows.length - 1].scraped_at;
      // Format date for next query
      const formattedDate = new Date(latestScrapedAt).toISOString().slice(0, 19).replace('T', ' ');
      await redis.set('sulekha:es_last_sync', formattedDate);
      console.log(`✅ Synced ${rows.length} leads to Elasticsearch. Last sync: ${formattedDate}`);
    }
  } catch (error) {
    console.warn('⚠️ ES Sync failed:', (error as Error).message);
    // [ES-4] ES down -> log WARNING, retry next cycle, never crash
  }
}
