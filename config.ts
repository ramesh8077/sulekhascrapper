import dotenv from 'dotenv';
dotenv.config();

/**
 * Centralized configuration for the Sulekha Scraper & Dashboard.
 * All hardcoded values are consolidated here as per [C6].
 */
export const CONFIG = {
  // MySQL Configuration
  DB: {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'password', // USER: Update this
    database: process.env.DB_NAME || 'sulekha_scraper',
    port: parseInt(process.env.DB_PORT || '3306'),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  },

  // Redis Configuration
  REDIS: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
  },

  // Elasticsearch Configuration
  ES: {
    node: process.env.ES_NODE || 'http://localhost:9200',
    index: 'sulekha_leads',
  },

  // BullMQ Configuration
  QUEUES: {
    scrape: 'scrapeQueue',
    sync: 'syncQueue',
    retry: 'retryQueue',
  },

  // Scraper Settings
  SCRAPER: {
    concurrency: 5,
    batchSize: 500, // [C5] Bulk insert size
    urlBatchSize: 1000, // [C2] Stream batch size
    flushIntervalMs: 30000, // Flush MySQL batch every 30s
    userRotations: 100, // Rotate session every 100 reqs
    torControlPort: 9051,
    torProxyPort: 9050,
    ipCheckEndpoints: [
      "https://api.ipify.org",
      "https://ifconfig.me/ip",
      "https://icanhazip.com"
    ],
  },

  // Auth & Security
  AUTH: {
    jwtSecret: process.env.JWT_SECRET || 'sup3r-s3cr3t-k3y-f0r-sul3kha',
    expiresIn: '24h',
    saltRounds: 10,
  },

  // Paths
  PATHS: {
    urlsFile: 'urls.txt',
    manualReviewLog: 'logs/manual_review.txt',
  }
};
