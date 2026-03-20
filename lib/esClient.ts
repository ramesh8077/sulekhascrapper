import { Client } from '@elastic/elasticsearch';
import { CONFIG } from '../config';

/**
 * Elasticsearch 9.x Client.
 * Configured for local dev without security by default as per [ES-1].
 */
export const esClient = new Client({
  node: CONFIG.ES.node,
  maxRetries: 3,
  requestTimeout: 30000,
});

/**
 * Checks if Elasticsearch is reachable.
 * @returns Promise<boolean>
 */
export async function checkEsHealth(): Promise<boolean> {
  try {
    await esClient.ping();
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Creates the sulekha_leads index with mapping if it doesn't exist.
 * Uses Lucene 10 features available in ES 9.3.
 */
export async function createIndexIfNotExists(): Promise<void> {
  const exists = await esClient.indices.exists({ index: CONFIG.ES.index });
  if (exists) return;

  await esClient.indices.create({
    index: CONFIG.ES.index,
    body: {
      settings: {
        number_of_shards: 1,
        number_of_replicas: 0,
        analysis: {
          analyzer: {
            indian_text: {
              type: 'custom',
              tokenizer: 'standard',
              filter: ['lowercase', 'asciifolding'],
            },
          },
        },
      },
      mappings: {
        properties: {
          mysql_id: { type: 'long' },
          unique_key: { type: 'keyword' },
          mobile: { type: 'keyword' },
          business: {
            type: 'text',
            analyzer: 'indian_text',
            fields: { raw: { type: 'keyword' } },
          },
          pin_code: { type: 'keyword' },
          address: { type: 'text', analyzer: 'indian_text' },
          category: {
            type: 'text',
            analyzer: 'indian_text',
            fields: { raw: { type: 'keyword' } },
          },
          rating: { type: 'keyword' },
          reviews_count: { type: 'integer' },
          source_url: { type: 'keyword' },
          scraped_at: { type: 'date' },
        },
      },
    },
  });
  console.log(`Index ${CONFIG.ES.index} created successfully.`);
}
