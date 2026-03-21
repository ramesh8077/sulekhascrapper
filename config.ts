import dotenv from 'dotenv';
import path from 'path';

// Explicitly load .env from current directory
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

console.log(`[INIT] Loaded environment from: ${path.resolve(process.cwd(), '.env')}`);
console.log(`[INIT] Database Host: ${process.env.DB_HOST || 'localhost (default)'}`);
console.log(`[INIT] Database Port: ${process.env.DB_PORT || '3306 (default)'}`);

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
    connectionLimit: 50, // Increased from 10 to handle parallel dashboard & scraper requests
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    idleTimeout: 30000, // 30 seconds idle timeout
    connectTimeout: 20000, // 20 seconds
  },

  // Redis Configuration
  REDIS: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    username: process.env.REDIS_USER || '',
    password: process.env.REDIS_PASSWORD || '',
  },

  // Elasticsearch Configuration
  ES: {
    node: process.env.ES_NODE || 'http://localhost:9200',
    index: 'sulekha_leads',
  },

  // BullMQ Configuration
  QUEUES: {
    discovery: 'discoveryQueue',
    scrape: 'scrapeQueue',
    sync: 'syncQueue',
    retry: 'retryQueue',
  },

  // Scraper Settings
  SCRAPER: {
    useTor: process.env.USE_TOR === 'true',
    concurrency: 10,
    batchSize: 10, // [C5] Bulk insert size
    urlBatchSize: 1000, // [C2] Stream batch size
    flushIntervalMs: 5000, // Flush MySQL batch every 5s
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

  // Sulekha Specifics
  SULEKHA: {
    baseUrl: 'https://www.sulekha.com',
  },

  // Paths
  PATHS: {
    urlsFile: 'urls.txt',
    manualReviewLog: 'logs/manual_review.txt',
  },

  // Email Configuration (SMTP)
  MAIL: {
    host: process.env.MAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.MAIL_PORT || '587'),
    user: process.env.MAIL_USER || '', // Gmail address
    pass: process.env.MAIL_PASS || '', // Gmail App Password
    from: process.env.MAIL_FROM || '"Sulekha Scraper" <noreply@sulekha.com>',
  }
};
