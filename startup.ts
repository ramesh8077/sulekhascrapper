import { createTableIfNotExists } from './scraper/storage';
import { checkEsHealth, createIndexIfNotExists } from './lib/esClient';
import { redis } from './lib/redisClient';
import { CONFIG } from './config';
import { execSync } from 'child_process';

/**
 * Startup script to perform health checks and initialize databases.
 * Runs before the application or workers start.
 */
async function startup() {
  console.log('🚀 Starting Sulekha Scraper initialization...');

  try {
    // 1. Redis Health Check
    console.log('Checking Redis...');
    const redisStatus = await redis.ping();
    if (redisStatus !== 'PONG') throw new Error('Redis not responding');
    console.log('✅ Redis is UP');

    // 2. MySQL Health Check & Init
    console.log('Checking MySQL & Initializing tables...');
    await createTableIfNotExists();
    console.log('✅ MySQL is UP and tables are ready');

    // 3. Elasticsearch Health Check & Init
    console.log('Checking Elasticsearch...');
    const esUp = await checkEsHealth();
    if (esUp) {
      await createIndexIfNotExists();
      console.log('✅ Elasticsearch is UP and index is ready');
    } else {
      console.warn('⚠️ Elasticsearch is DOWN. Sync will be disabled but scraper will continue.');
    }

    // 4. Playwright Browser Installation Check
    console.log('Checking Playwright...');
    try {
      execSync('npx playwright install chromium', { stdio: 'inherit' });
      console.log('✅ Playwright Chromium is ready');
    } catch (e) {
      console.error('❌ Failed to install Playwright browser');
      process.exit(1);
    }

    console.log('✨ Initialization complete. All systems ready.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Startup failed:', error);
    console.log('\nFIX COMMANDS:');
    console.log('sudo service mysql start');
    console.log('sudo service redis-server start');
    process.exit(1);
  }
}

startup();
