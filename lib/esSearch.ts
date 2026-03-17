import { esClient } from './esClient';
import { CONFIG } from '../config';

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
  page: number = 1,
  size: number = 20
) {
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
  if (category) filter.push({ term: { 'category.raw': category } });
  if (pinCode) filter.push({ term: { pin_code: pinCode } });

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
}

/**
 * Gets analytics aggregations from ES.
 */
export async function getAnalytics() {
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
}

/**
 * Suggests business names based on prefix.
 */
export async function suggestBusiness(prefix: string) {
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
}
