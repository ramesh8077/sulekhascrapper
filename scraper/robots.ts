import axios from 'axios';
import robotsParser from 'robots-parser';

/**
 * [SC-8] Robots.txt Checker.
 */

let robots: any = null;

/**
 * Fetches and parses sulekha.com/robots.txt.
 */
export async function initRobotsCheck(): Promise<void> {
  const url = 'https://www.sulekha.com/robots.txt';
  try {
    const resp = await axios.get(url, { timeout: 10000 });
    robots = robotsParser(url, resp.data);
    console.log('✅ Robots.txt parsed.');
  } catch (e) {
    console.warn('⚠️ Could not fetch robots.txt, assuming all allowed.');
    robots = robotsParser(url, '');
  }
}

/**
 * Checks if a URL is allowed to be crawled.
 */
export function isAllowed(url: string): boolean {
  if (!robots) return true;
  return robots.isAllowed(url, 'Googlebot') || robots.isAllowed(url, '*');
}

/**
 * Gets crawl delay from robots.txt.
 */
export function getCrawlDelay(): number {
  if (!robots) return 0;
  return (robots.getCrawlDelay('*') || 0) * 1000;
}
