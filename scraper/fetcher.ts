import { chromium, Browser, BrowserContext } from 'playwright';
import { CONFIG } from '../config';
import { FINGERPRINT_SCRIPT } from './fingerprint';
import { getUserAgent } from './antiBot';
import pLimit from 'p-limit';
import axios from 'axios';

const limit = pLimit(CONFIG.SCRAPER.concurrency);

/**
 * Try axios first (fast, lightweight), fallback to Playwright.
 */
export async function fetchWithPlaywright(url: string, proxy?: string): Promise<string | null> {
  return limit(async () => {
    // Add random delay between requests (2-5 seconds)
    await new Promise(r => setTimeout(r, Math.random() * 3000 + 2000));

    // Strategy 1: Axios (fast, works for most pages)
    try {
      const { data } = await axios.get(url, {
        headers: {
          'User-Agent': getUserAgent(),
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-IN,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate, br',
          'Connection': 'keep-alive',
          'Referer': 'https://www.sulekha.com/',
        },
        timeout: 30000,
        maxRedirects: 5,
      });

      // Check if we got actual content (not a block/captcha page)
      if (data && data.length > 1000 && !data.includes('captcha')) {
        console.log(`[Fetch] Axios success for ${url} (${data.length} chars)`);
        return data;
      }
      console.warn(`[Fetch] Axios got blocked/short response for ${url}, trying Playwright...`);
    } catch (err: any) {
      console.warn(`[Fetch] Axios failed for ${url} (${err.code || err.response?.status}), trying Playwright...`);
    }

    // Strategy 2: Playwright fallback (reuse browser)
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

      await context.addInitScript(FINGERPRINT_SCRIPT);
      const page = await context.newPage();

      const response = await page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: 60000
      });

      if (!response) throw new Error('No response');
      const status = response.status();

      if (status === 429 || status === 403) {
        console.warn(`[Fetch] Playwright blocked (${status}) on ${url}`);
        return null;
      }

      await page.waitForTimeout(Math.random() * 2000 + 1000);
      await page.evaluate(() => window.scrollBy(0, Math.random() * 500 + 200));

      return await page.content();
    } catch (error) {
      console.error(`[Fetch] Playwright also failed for ${url}:`, (error as Error).message);
      return null;
    } finally {
      if (context) await context.close();
      if (browser) await browser.close();
    }
  });
}