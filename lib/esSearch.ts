import { esClient } from './esClient';
import { CONFIG } from '../config';
import { pool } from './mysqlPool';
import { redis } from './redisClient';

/**
 * [ES-5] Elasticsearch Search & Analytics Functions.
 */

/**
 * Some deployments have `text` fields with `.keyword`,
 * while newer indices may already be `keyword`.
 */
function getPinCodeAggFields(): string[] {
  return ['pin_code.keyword', 'pin_code'];
}

function getCategoryAggFields(): string[] {
  // Avoid plain `category` text field for terms aggs (fielddata disabled).
  return ['category.raw', 'category.keyword'];
}

function extractCityFromAddress(address?: string | null): string | null {
  if (!address) return null;
  const cleaned = address
    .replace(/\b\d{6}\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return null;

  const parts = cleaned
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;

  const city = parts[parts.length - 1]
    .replace(/[^a-zA-Z\s.-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!city || city.length < 2) return null;
  return city
    .toLowerCase()
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

async function getTopCitiesFromMySQL(limit: number = 8) {
  // [PERF] Limit to last 5000 rows to avoid memory/CPU explosion if table is huge
  const [rows]: any = await pool.query('SELECT address FROM sulekha_leads WHERE address IS NOT NULL ORDER BY scraped_at DESC LIMIT 5000');
  const counts = new Map<string, number>();

  for (const row of rows) {
    const city = extractCityFromAddress(row.address);
    if (!city) continue;
    counts.set(city, (counts.get(city) || 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, value]) => ({ name, value }));
}

async function getTopCategoryReviewsFromMySQL(limit: number = 20) {
  const [rows]: any = await pool.query(
    `SELECT 
      category as name,
      CASE
        WHEN COALESCE(SUM(reviews_count), 0) > 0 THEN COALESCE(SUM(reviews_count), 0)
        ELSE SUM(CASE WHEN rating IS NOT NULL AND TRIM(rating) <> '' THEN 1 ELSE 0 END)
      END as value
     FROM sulekha_leads
     WHERE category IS NOT NULL AND TRIM(category) <> ''
     GROUP BY category
     ORDER BY value DESC
     LIMIT ?`,
    [limit]
  );

  return rows.map((r: any) => ({
    name: r.name,
    value: Number(r.value || 0),
  }));
}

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
  const hydrateRatingAndReviews = async (rows: any[]) => {
    if (!rows || rows.length === 0) return rows;
    const uniqueKeys = rows
      .map((r: any) => r?.unique_key)
      .filter((k: any) => typeof k === 'string' && k.trim() !== '');
    if (uniqueKeys.length === 0) return rows;

    const placeholders = uniqueKeys.map(() => '?').join(',');
    const [metaRows]: any = await pool.query(
      `SELECT unique_key, rating, reviews_count
       FROM sulekha_leads
       WHERE unique_key IN (${placeholders})`,
      uniqueKeys
    );

    const metaByKey = new Map<string, any>(
      (metaRows || []).map((r: any) => [r.unique_key, r])
    );

    return rows.map((row: any) => {
      const meta = metaByKey.get(row?.unique_key);
      if (!meta) return row;
      return {
        ...row,
        rating: row?.rating ?? meta.rating ?? null,
        reviews_count: row?.reviews_count ?? meta.reviews_count ?? 0,
      };
    });
  };

  const searchLeadsFromMySQL = async () => {
    const offset = (page - 1) * size;
    let sql = 'SELECT * FROM sulekha_leads WHERE 1=1';
    const params: any[] = [];

    if (query) {
      const q = query.trim();
      const digitsOnly = q.replace(/\D/g, '');
      const isLikelyMobile = digitsOnly.length >= 7;

      if (isLikelyMobile) {
        // Numeric queries should still match across all searchable columns.
        sql += ' AND (mobile = ? OR mobile LIKE ? OR business LIKE ? OR category LIKE ? OR address LIKE ? OR pin_code LIKE ? OR source_url LIKE ?)';
        const likeQ = `%${q}%`;
        params.push(digitsOnly, `${digitsOnly}%`, likeQ, likeQ, likeQ, likeQ, likeQ);
      } else {
        const likeQ = `%${q}%`;
        sql += ' AND (business LIKE ? OR category LIKE ? OR address LIKE ? OR mobile LIKE ? OR pin_code LIKE ? OR source_url LIKE ?)';
        params.push(likeQ, likeQ, likeQ, likeQ, likeQ, likeQ);
      }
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
      results: await hydrateRatingAndReviews(rows),
    };
  };

  try {
    const from = (page - 1) * size;
    const must: any[] = [];
    if (query) {
      const q = query.trim();
      const digitsOnly = q.replace(/\D/g, '');
      const isLikelyMobile = digitsOnly.length >= 7;

      if (isLikelyMobile) {
        must.push({
          bool: {
            should: [
              { term: { mobile: digitsOnly } },
              { prefix: { mobile: digitsOnly } },
              { wildcard: { 'business.raw': { value: `*${q.toLowerCase()}*`, case_insensitive: true } } },
              { wildcard: { 'category.raw': { value: `*${q.toLowerCase()}*`, case_insensitive: true } } },
              { wildcard: { 'address.raw': { value: `*${q.toLowerCase()}*`, case_insensitive: true } } },
              { wildcard: { pin_code: { value: `*${digitsOnly}*`, case_insensitive: true } } },
              { wildcard: { source_url: { value: `*${q.toLowerCase()}*`, case_insensitive: true } } },
            ],
            minimum_should_match: 1,
          },
        });
      } else {
        must.push({
          bool: {
            should: [
              { match_phrase: { business: { query: q, boost: 6 } } },
              { match_phrase: { category: { query: q, boost: 4 } } },
              { match_phrase: { address: { query: q, boost: 4 } } },
              { match: { business: { query: q, operator: 'and', boost: 3 } } },
              { match: { category: { query: q, operator: 'and', boost: 2 } } },
              { match: { address: { query: q, operator: 'and', boost: 2 } } },
              { wildcard: { mobile: { value: `*${q}*`, case_insensitive: true } } },
              { wildcard: { pin_code: { value: `*${q}*`, case_insensitive: true } } },
              { wildcard: { source_url: { value: `*${q.toLowerCase()}*`, case_insensitive: true } } },
              { wildcard: { 'business.raw': { value: `*${q.toLowerCase()}*`, case_insensitive: true } } },
              { wildcard: { 'category.raw': { value: `*${q.toLowerCase()}*`, case_insensitive: true } } },
              { wildcard: { 'address.raw': { value: `*${q.toLowerCase()}*`, case_insensitive: true } } },
            ],
            minimum_should_match: 1,
          },
        });
      }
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

    const esTotalRaw: any = body.hits.total;
    const esTotal =
      typeof esTotalRaw === 'number' ? esTotalRaw : esTotalRaw?.value || 0;

    // Keep results in sync with DB when ES indexing lags behind inserts.
    const mysqlCountResult = await searchLeadsFromMySQL();
    if (mysqlCountResult.total > esTotal) {
      return mysqlCountResult;
    }

    const esRows = body.hits.hits.map((h: any) => h._source);
    return {
      total: esTotal,
      results: await hydrateRatingAndReviews(esRows),
    };
  } catch (error) {
    console.warn('⚠️ ES Search failed, falling back to MySQL:', (error as Error).message);
    return searchLeadsFromMySQL();
  }
}

/**
 * Gets analytics aggregations from ES.
 */
export async function getAnalytics() {
  const cacheKey = 'analytics:charts';
  try {
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached);
  } catch (e) {
    console.warn('[REDIS] Cache read failed');
  }

  const result = await (async () => {
    try {
    let body: any = null;
    let lastError: unknown = null;
    const categoryFields = getCategoryAggFields();
    const pinFields = getPinCodeAggFields();

    for (const categoryField of categoryFields) {
      for (const pinField of pinFields) {
        try {
          body = await esClient.search({
            index: CONFIG.ES.index,
            size: 0,
            body: {
              aggs: {
                by_category: {
                  terms: { field: categoryField, size: 20 },
                },
                by_category_reviews: {
                  terms: {
                    field: categoryField,
                    size: 20,
                    order: { total_reviews: 'desc' },
                  },
                  aggs: {
                    total_reviews: {
                      sum: { field: 'reviews_count' },
                    },
                  },
                },
                by_pin_code: {
                  terms: { field: pinField, size: 20 },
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
          lastError = null;
          break;
        } catch (error) {
          lastError = error;
        }
      }
      if (body) break;
    }

    if (!body) throw (lastError as Error);

    const aggs = body.aggregations as any;

    const byCity = await getTopCitiesFromMySQL();
    const esByCategory =
      aggs.by_category?.buckets?.map((b: any) => ({ name: b.key, value: b.doc_count })) || [];
    const esByCategoryReviews =
      aggs.by_category_reviews?.buckets?.map((b: any) => ({
        name: b.key,
        value: Number(b.total_reviews?.value || 0),
      })) || [];
    const esByPinCode =
      aggs.by_pin_code?.buckets?.map((b: any) => ({ name: b.key, value: b.doc_count })) || [];

    // If category agg is empty (text-only mapping), use MySQL-derived chart sets.
    if (esByCategory.length === 0) {
      const [[byCategory], [byPinCode], [overTime], [total], byCategoryReviews]: any = await Promise.all([
        pool.query('SELECT category as name, COUNT(*) as value FROM sulekha_leads GROUP BY category ORDER BY value DESC LIMIT 20'),
        pool.query('SELECT pin_code as name, COUNT(*) as value FROM sulekha_leads GROUP BY pin_code ORDER BY value DESC LIMIT 20'),
        pool.query('SELECT DATE(scraped_at) as date, COUNT(*) as count FROM sulekha_leads GROUP BY DATE(scraped_at) ORDER BY date ASC'),
        pool.query('SELECT COUNT(*) as total FROM sulekha_leads'),
        getTopCategoryReviewsFromMySQL(20),
      ]);
      return {
        by_category: byCategory,
        by_category_reviews: byCategoryReviews,
        by_pin_code: byPinCode,
        by_city: byCity,
        leads_over_time: overTime.map((r: any) => ({ ...r, date: r.date.toISOString().split('T')[0] })),
        total_leads: total[0].total,
      };
    }

    const needsCategoryReviewsFallback = esByCategoryReviews.length === 0 || esByCategoryReviews.every((b: any) => Number(b.value || 0) === 0);
    const byCategoryReviews = needsCategoryReviewsFallback
      ? await getTopCategoryReviewsFromMySQL(20)
      : esByCategoryReviews;

    return {
      by_category: esByCategory,
      by_category_reviews: byCategoryReviews,
      by_pin_code: esByPinCode,
      by_city: byCity,
      leads_over_time: aggs.leads_over_time.buckets.map((b: any) => ({
        date: b.key_as_string,
        count: b.doc_count,
      })),
      total_leads: aggs.total_leads.value,
    };
  } catch (error) {
    console.warn('⚠️ ES Analytics unavailable; using MySQL fallback.');
    
    const [
      [byCategory],
      [byPinCode],
      [overTime],
      [total],
      byCategoryReviews,
    ]: any = await Promise.all([
      pool.query('SELECT category as name, COUNT(*) as value FROM sulekha_leads GROUP BY category ORDER BY value DESC LIMIT 20'),
      pool.query('SELECT pin_code as name, COUNT(*) as value FROM sulekha_leads GROUP BY pin_code ORDER BY value DESC LIMIT 20'),
      pool.query('SELECT DATE(scraped_at) as date, COUNT(*) as count FROM sulekha_leads GROUP BY DATE(scraped_at) ORDER BY date ASC'),
      pool.query('SELECT COUNT(*) as total FROM sulekha_leads'),
      getTopCategoryReviewsFromMySQL(20),
    ]);
    const byCity = await getTopCitiesFromMySQL();

    return {
      by_category: byCategory,
      by_category_reviews: byCategoryReviews,
      by_pin_code: byPinCode,
      by_city: byCity,
      leads_over_time: overTime.map((r: any) => ({ ...r, date: r.date.toISOString().split('T')[0] })),
      total_leads: total[0].total,
    };
  }
  })();

  try {
    await redis.set(cacheKey, JSON.stringify(result), 'EX', 300); // 5 mins cache
  } catch (e) {
    console.warn('[REDIS] Cache write failed');
  }
  return result;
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
  const cacheKey = 'analytics:quickstats';
  try {
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached);
  } catch (e) {
    console.warn('[REDIS] Cache read failed');
  }

  const result = await (async () => {
    try {
    const today = new Date().toISOString().slice(0, 10);
    const startOfToday = `${today} 00:00:00`;
    let body: any = null;
    let lastError: unknown = null;
    const categoryFields = getCategoryAggFields();
    const pinFields = getPinCodeAggFields();

    for (const categoryField of categoryFields) {
      for (const pinField of pinFields) {
        try {
          body = await esClient.search({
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
                  terms: { field: categoryField, size: 1 }
                },
                top_pin_code: {
                  terms: { field: pinField, size: 1 }
                }
              }
            }
          });
          lastError = null;
          break;
        } catch (error) {
          lastError = error;
        }
      }
      if (body) break;
    }

    if (!body) throw (lastError as Error);

    const aggs = body.aggregations as any;
    const esTotalLeads = (body.hits.total as any).value || 0;
    const esLeadsToday = aggs.leads_today.doc_count || 0;

    // ES may lag behind MySQL until sync catches up; use DB counts as authoritative.
    const [[totalLeadsResult], [leadsTodayResult], [topCategoryResult], [topPinResult]]: any = await Promise.all([
      pool.query('SELECT COUNT(*) as total FROM sulekha_leads'),
      pool.query('SELECT COUNT(*) as total FROM sulekha_leads WHERE scraped_at >= ?', [startOfToday]),
      pool.query("SELECT category, COUNT(*) as count FROM sulekha_leads WHERE category IS NOT NULL AND TRIM(category) <> '' GROUP BY category ORDER BY count DESC LIMIT 1"),
      pool.query("SELECT pin_code, COUNT(*) as count FROM sulekha_leads WHERE pin_code IS NOT NULL AND TRIM(pin_code) <> '' GROUP BY pin_code ORDER BY count DESC LIMIT 1"),
    ]);
    const mysqlTotalLeads = totalLeadsResult[0]?.total ?? 0;
    const mysqlLeadsToday = leadsTodayResult[0]?.total ?? 0;
    const mysqlTopCategory = topCategoryResult[0]?.category || 'N/A';
    const mysqlTopPin = topPinResult[0]?.pin_code || 'N/A';
    const esTopCategory = aggs.top_category?.buckets?.[0]?.key;
    const esTopPin = aggs.top_pin_code?.buckets?.[0]?.key;

    return {
      total_leads: Math.max(esTotalLeads, mysqlTotalLeads),
      leads_today: Math.max(esLeadsToday, mysqlLeadsToday),
      top_category: esTopCategory || mysqlTopCategory,
      top_pin_code: esTopPin || mysqlTopPin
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
  })();

  try {
    await redis.set(cacheKey, JSON.stringify(result), 'EX', 60); // 1 min cache for quick stats
  } catch (e) {
    console.warn('[REDIS] Cache write failed');
  }
  return result;
}
