import { esClient } from './esClient';
import { CONFIG } from '../config';
import { pool } from './mysqlPool';

/**
 * [ES-5] Elasticsearch Search & Analytics Functions.
 */

/**
 * Searches leads using Elasticsearch.
 */
export async function searchLeads(
  query?: string,
  category?: string,
  pinCode?: string,
  city?: string,
  page: number = 1,
  size: number = 20
) {
  try {
    const from = (page - 1) * size;
    const must: any[] = [];
    if (query) {
      must.push({
        multi_match: {
          query,
          fields: ['business^3', 'category^2', 'address', 'mobile'],
          fuzziness: 'AUTO',
        },
      });
    } else {
      must.push({ match_all: {} });
    }

    const filter: any[] = [];
    if (category) filter.push({ match: { category } });
    if (pinCode) filter.push({ term: { pin_code: pinCode } });
    if (city) filter.push({ match: { address: city } });

    const body = await esClient.search({
      index: CONFIG.ES.index,
      from,
      size,
      body: {
        query: {
          bool: { must, filter },
        },
        sort: [{ scraped_at: 'desc' }],
      },
    });

    return {
      total: (body.hits.total as any).value || 0,
      results: body.hits.hits.map((h: any) => h._source),
    };
  } catch (error) {
    console.warn('⚠️ ES Search failed, falling back to MySQL:', (error as Error).message);
    const offset = (page - 1) * size;
    let sql = 'SELECT * FROM sulekha_leads WHERE 1=1';
    const params: any[] = [];
    
    if (query) {
      sql += ' AND (business LIKE ? OR category LIKE ? OR address LIKE ? OR mobile LIKE ?)';
      const q = `%${query}%`;
      params.push(q, q, q, q);
    }
    if (category) {
      sql += ' AND category LIKE ?';
      params.push(`%${category}%`);
    }
    if (pinCode) {
      sql += ' AND pin_code = ?';
      params.push(pinCode);
    }
    if (city) {
      sql += ' AND address LIKE ?';
      params.push(`%${city}%`);
    }

    const [countResult]: any = await pool.query(`SELECT COUNT(*) as total FROM (${sql}) as t`, params);
    sql += ' ORDER BY scraped_at DESC LIMIT ? OFFSET ?';
    params.push(size, offset);
    
    const [rows]: any = await pool.query(sql, params);
    return {
      total: countResult[0].total,
      results: rows,
    };
  }
}

/**
 * Gets analytics aggregations from ES.
 */
export async function getAnalytics() {
  try {
    const body = await esClient.search({
      index: CONFIG.ES.index,
      size: 0,
      body: {
        aggs: {
          by_category: {
            terms: { field: 'category.raw', size: 20 },
          },
          by_pin_code: {
            terms: { field: 'pin_code', size: 20 },
          },
          leads_over_time: {
            date_histogram: { field: 'scraped_at', calendar_interval: 'day' },
          },
          total_leads: {
            value_count: { field: 'unique_key' },
          },
        },
      },
    });

    const aggs = body.aggregations as any;

    return {
      by_category: aggs.by_category.buckets.map((b: any) => ({ name: b.key, value: b.doc_count })),
      by_pin_code: aggs.by_pin_code.buckets.map((b: any) => ({ name: b.key, value: b.doc_count })),
      leads_over_time: aggs.leads_over_time.buckets.map((b: any) => ({
        date: b.key_as_string,
        count: b.doc_count,
      })),
      total_leads: aggs.total_leads.value,
    };
  } catch (error) {
    console.warn('⚠️ ES Analytics failed, falling back to MySQL:', (error as Error).message);
    
    const [
      [byCategory],
      [byPinCode],
      [overTime],
      [total]
    ]: any = await Promise.all([
      pool.query('SELECT category as name, COUNT(*) as value FROM sulekha_leads GROUP BY category ORDER BY value DESC LIMIT 20'),
      pool.query('SELECT pin_code as name, COUNT(*) as value FROM sulekha_leads GROUP BY pin_code ORDER BY value DESC LIMIT 20'),
      pool.query('SELECT DATE(scraped_at) as date, COUNT(*) as count FROM sulekha_leads GROUP BY DATE(scraped_at) ORDER BY date ASC'),
      pool.query('SELECT COUNT(*) as total FROM sulekha_leads')
    ]);

    return {
      by_category: byCategory,
      by_pin_code: byPinCode,
      leads_over_time: overTime.map((r: any) => ({ ...r, date: r.date.toISOString().split('T')[0] })),
      total_leads: total[0].total,
    };
  }
}

/**
 * Suggests business names based on prefix.
 */
export async function suggestBusiness(prefix: string) {
  try {
    const body = await esClient.search({
      index: CONFIG.ES.index,
      size: 5,
      body: {
        query: {
          match_phrase_prefix: {
            business: {
              query: prefix,
              max_expansions: 10,
            },
          },
        },
      },
    });

    return body.hits.hits.map((h: any) => h._source.business);
  } catch (error) {
    console.warn('⚠️ ES Suggestions failed, falling back to MySQL:', (error as Error).message);
    const [rows]: any = await pool.query(
      'SELECT DISTINCT business FROM sulekha_leads WHERE business LIKE ? LIMIT 5',
      [`${prefix}%`]
    );
    return rows.map((r: any) => r.business);
  }
}

/**
 * Gets high-level stats quickly from Elasticsearch.
 */
export async function getQuickStats() {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const body = await esClient.search({
      index: CONFIG.ES.index,
      size: 0,
      body: {
        query: { match_all: {} },
        aggs: {
          leads_today: {
            filter: {
              range: { scraped_at: { gte: today } }
            }
          },
          top_category: {
            terms: { field: 'category.raw', size: 1 }
          },
          top_pin_code: {
            terms: { field: 'pin_code', size: 1 }
          }
        }
      }
    });

    const aggs = body.aggregations as any;
    const totalLeads = (body.hits.total as any).value || 0;

    return {
      total_leads: totalLeads,
      leads_today: aggs.leads_today.doc_count,
      top_category: aggs.top_category.buckets[0]?.key || 'N/A',
      top_pin_code: aggs.top_pin_code.buckets[0]?.key || 'N/A'
    };
  } catch (error) {
    console.warn('⚠️ ES QuickStats failed, falling back to MySQL:', (error as Error).message);
    const startOfToday = new Date().toISOString().slice(0, 10) + ' 00:00:00';
    
    const [
      [totalLeadsResult],
      [leadsTodayResult],
      [topCategoryResult],
      [topPinResult]
    ]: any = await Promise.all([
      pool.query('SELECT COUNT(*) as total FROM sulekha_leads'),
      pool.query('SELECT COUNT(*) as total FROM sulekha_leads WHERE scraped_at >= ?', [startOfToday]),
      pool.query('SELECT category, COUNT(*) as count FROM sulekha_leads GROUP BY category ORDER BY count DESC LIMIT 1'),
      pool.query('SELECT pin_code, COUNT(*) as count FROM sulekha_leads GROUP BY pin_code ORDER BY count DESC LIMIT 1')
    ]);

    return {
      total_leads: totalLeadsResult[0].total,
      leads_today: leadsTodayResult[0].total,
      top_category: topCategoryResult[0]?.category || 'N/A',
      top_pin_code: topPinResult[0]?.pin_code || 'N/A'
    };
  }
}
