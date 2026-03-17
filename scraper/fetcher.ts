import { chromium, Browser, BrowserContext, Page } from 'playwright';
import { CONFIG } from '../config';
import { FINGERPRINT_SCRIPT } from './fingerprint';
import { getUserAgent } from './antiBot';
import pLimit from 'p-limit';

/**
 * [SC-4] Playwright fetcher with advanced anti-bot layers.
 */

const limit = pLimit(CONFIG.SCRAPER.concurrency);

/**
 * Fetches a page content using Playwright.
 * Handles retries, proxy rotation, and anti-bot evasion.
 */
export async function fetchWithPlaywright(url: string, proxy?: string): Promise<string | null> {
  return limit(async () => {
    let browser: Browser | null = null;
    let context: BrowserContext | null = null;
    
    try {
      browser = await chromium.launch({ 
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-blink-features=AutomationControlled',
          proxy ? `--proxy-server=${proxy}` : ''
        ].filter(Boolean)
      });

      context = await browser.newContext({
        userAgent: getUserAgent(),
        viewport: { width: 1366, height: 768 },
        locale: 'en-IN',
        timezoneId: 'Asia/Kolkata',
      });

      // Inject Fingerprint Spoofing
      await context.addInitScript(FINGERPRINT_SCRIPT);

      const page = await context.newPage();
      
      // Navigate with timeout
      const response = await page.goto(url, { 
        waitUntil: 'domcontentloaded', 
        timeout: 60000 
      });

      if (!response) throw new Error('No response');
      const status = response.status();

      // Handle common anti-bot status codes
      if (status === 429) {
        console.warn(` Rate limited on ${url}. Waiting 65s...`);
        return null; // Will be retried by BullMQ
      }
      if (status === 403) {
        console.warn(` Forbidden on ${url}. Blocked?`);
        return null;
      }

      // Interaction simulation
      await page.waitForTimeout(Math.random() * 2000 + 1000);
      await page.evaluate(() => window.scrollBy(0, Math.random() * 500 + 200));

      const content = await page.content();
      
      return content;
    } catch (error) {
      console.error(`Error fetching ${url}:`, (error as Error).message);
      return null;
    } finally {
      if (context) await context.close();
      if (browser) await browser.close();
    }
  });
}
