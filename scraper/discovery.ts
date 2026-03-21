import axios from 'axios';
import { chromium, Page } from 'playwright';
import { addUrlsToQueue } from './urlQueue';
import { pool } from '../lib/mysqlPool';
import { CONFIG } from '../config';
import { isJobActive } from './utils';
import pLimit from 'p-limit';

const UA = {
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
    'Accept': 'application/json',
    'Accept-Language': 'en-US,en;q=0.5',
    'Referer': 'https://www.sulekha.com/',
  },
  timeout: 30000
};

/**
 * Dismiss common Sulekha popups that block interaction.
 */
async function dismissPopups(page: Page) {
  try {
    const popupSelectors = [
      'button.close', 
      '.modal-header .close', 
      'i.close-popup', 
      '.sd-dialog .close', 
      '.sd-dialog-close',
      '#stoptune .close',
      '.lead-form-container .close',
      'button:has-text("No thanks")',
      'button:has-text("Skip")',
      '[class*="close"]'
    ];

    for (const selector of popupSelectors) {
      const btn = await page.$(selector);
      if (btn && await btn.isVisible()) {
        console.log(`[Discovery] Dismissing popup with selector: ${selector}`);
        await btn.click({ force: true });
        await page.waitForTimeout(500);
      }
    }
  } catch (err) {
    // Ignore popup dismissal errors
  }
}

async function getCityId(cityName: string): Promise<{ cityId: number; citySlug: string } | null> {
  const cleanName = cityName.trim();
  
  try {
    const { data } = await axios.get(
      `https://azsearch.sulekha.com/api/search/city-locality?query=${encodeURIComponent(cleanName)}`,
      UA
    );
    if (data.result && data.result.length > 0) {
      // Try exact city match first
      const exactCity = data.result.find((r: any) =>
        r.type === 'Location' && r.cityName.toLowerCase() === cleanName.toLowerCase()
      );
      
      // If no exact match, take first result (closest match)
      const city = exactCity || data.result[0];

      console.log(`[Discovery] City found: ${city.cityName} (ID: ${city.cityId}, Slug: ${city.cityUrl})`);
      return { cityId: city.cityId, citySlug: city.cityUrl };
    }
  } catch (err: any) {
    console.warn(`[Discovery] City lookup failed: ${err.message}`);
  }

  // Fallback: city not found at all, still return null
  console.warn(`[Discovery] City "${cleanName}" not found on Sulekha`);
  return null;
}

/**
 * Extracts category component from a listing URL.
 * Example: https://www.sulekha.com/packers-and-movers/noida -> packers-and-movers
 */
function extractCategoryFromUrl(listingUrl: string): string | null {
  try {
    const url = new URL(listingUrl);
    const pathParts = url.pathname.split('/').filter(p => p.length > 0);
    if (pathParts.length > 0) {
      // The first part is usually the category, but skip it if it's 'profile'
      const cat = pathParts[0];
      if (cat.toLowerCase() === 'profile' || cat.toLowerCase() === 'business' || cat.toLowerCase() === 'collateral') {
        return null;
      }
      // Basic cleaning: replace-dashes-with-spaces and capitalize
      return cat.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    }
  } catch {}
  return null;
}

async function getSuggestionUrls(keyword: string, citySlug: string, cityId: number): Promise<{title: string, url: string}[]> {
  try {
    const { data } = await axios.get(
      `https://azsearch.sulekha.com/api/search/home-common-search-v2?cityName=${encodeURIComponent(citySlug)}&query=${encodeURIComponent(keyword)}&cityId=${cityId}&wt=json`,
      UA
    );
    if (!data.result || data.result.length === 0) return [];

    const lowerKeyword = keyword.toLowerCase();
    
    return data.result
      .map((item: any) => ({
        title: item.title?.[0] || item.displayname || 'Unknown',
        url: item.url,
        docType: item.docType
      }))
      .filter((item: any) => {
        if (!item.url || !item.url.includes('sulekha.com')) return false;
        
        // Filter: Priority to categories (docType 2/4) or exact keyword matches
        const lowerTitle = item.title.toLowerCase();
        return lowerTitle.includes(lowerKeyword) || lowerKeyword.includes(lowerTitle) || item.docType === "2" || item.docType === "4";
      });
  } catch (err: any) {
    console.warn(`[Discovery] Search API failed: ${err.message}`);
  }
  return [];
}

async function extractProfilesFromListing(
  listingUrl: string,
  limit: number,
  browser: any, // Receive browser instance
  jobId?: number,
  category?: string
): Promise<string[]> {
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
    viewport: { width: 1366, height: 768 },
  });

  const allProfileUrls: Set<string> = new Set();
  const queuedUrls: Set<string> = new Set();

  try {
    const page = await context.newPage();
    console.log(`[Discovery] Navigating to: ${listingUrl}`);
    await page.goto(listingUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(2000);
    await dismissPopups(page);

    const getLinks = async () => {
      return await page.evaluate(() => {
        return Array.from(document.querySelectorAll('a[href*="/profile/"], a[href*="contact-address"]'))
          .map(a => (a as HTMLAnchorElement).href)
          .filter(href => !href.includes('list-your-business') && !href.includes('collateral'));
      });
    };

    let links = await getLinks();
    links.forEach((link: string) => { if (allProfileUrls.size < limit) allProfileUrls.add(link); });

    if (allProfileUrls.size > 0) {
      const firstBatch = Array.from(allProfileUrls);
      await addUrlsToQueue(firstBatch, false, category);
      firstBatch.forEach(u => queuedUrls.add(u));
      console.log(`[Discovery] Queued initial batch: ${firstBatch.length} profiles from ${listingUrl.split('/').pop()}`);
    }

    let clickCount = 0;
    const maxClicks = Math.ceil(limit / 10);
    let consecutiveNoResults = 0;

    while (clickCount < maxClicks && allProfileUrls.size < limit) {
      if (jobId && !await isJobActive(jobId)) break;

      // Periodic popup dismissal every 5 clicks or if suspiciously slow
      if (clickCount % 5 === 0) await dismissPopups(page);

      const viewMoreBtn = await page.$(
        'a:has-text("View More"), button:has-text("View More"), ' +
        'a:has-text("Load More"), button:has-text("Load More"), ' +
        'a:has-text("Show More"), button:has-text("Show More"), ' +
        '.view-more, .load-more, .show-more, ' +
        '[id*="viewmore"], [id*="loadmore"], [class*="viewmore"], [class*="loadmore"]'
      );

      if (!viewMoreBtn || !(await viewMoreBtn.isVisible())) {
        // Try scrolling to bottom to trigger lazy view-more
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.waitForTimeout(1000);
        const retryBtn = await page.$('a:has-text("View More"), button:has-text("View More"), .view-more, .load-more');
        if (!retryBtn) break;
      }

      try {
        await viewMoreBtn!.scrollIntoViewIfNeeded();
        await viewMoreBtn!.click({ timeout: 5000 });
        clickCount++;
        
        // Fast wait: wait for new content or a short timeout
        await page.waitForTimeout(800 + Math.random() * 400);
      } catch (err) {
        console.warn(`[Discovery] Click failed, might be blocked by popup. Dismissing and retrying...`);
        await dismissPopups(page);
        consecutiveNoResults++;
        if (consecutiveNoResults > 3) break;
        continue;
      }

      links = await getLinks();
      const newUrls: string[] = [];
      links.forEach((link: string) => {
        if (!queuedUrls.has(link) && allProfileUrls.size < limit) {
          allProfileUrls.add(link);
          newUrls.push(link);
        }
      });

      if (newUrls.length > 0) {
        await addUrlsToQueue(newUrls, false, category);
        newUrls.forEach(u => queuedUrls.add(u));
        consecutiveNoResults = 0;
        if (clickCount % 5 === 0 || allProfileUrls.size >= limit) {
          console.log(`[Discovery] Progress: ${allProfileUrls.size}/${limit} URLs found (Clicks: ${clickCount})`);
        }
      } else {
        consecutiveNoResults++;
        if (consecutiveNoResults > 5) break;
      }
    }

  } catch (err: any) {
    console.error(`[Discovery] Extraction failed on ${listingUrl}: ${err.message}`);
  } finally {
    await context.close();
  }

  return Array.from(allProfileUrls);
}

async function discoverWithApi(keyword: string, location: string, leadsLimit: number, jobId?: number): Promise<string[]> {
  const urlLimit = leadsLimit * 3;

  const cityInfo = await getCityId(location);
  if (!cityInfo) {
    console.warn(`[Discovery] City "${location}" not found`);
    return [];
  }

  const suggestions = await getSuggestionUrls(keyword, cityInfo.citySlug, cityInfo.cityId);
  if (suggestions.length === 0) {
    console.warn(`[Discovery] NO suggestions for "${keyword}" (Search results empty)`);
    return [];
  }

  console.log(`[Discovery] Suggestions fetched: ${suggestions.length}. Processing with concurrency 2...`);

  const allProfiles: Set<string> = new Set();
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const limitProcessor = pLimit(2); // Process 2 suggestions at once

  try {
    const tasks = suggestions.map((suggestion, index) => limitProcessor(async () => {
      if (allProfiles.size >= urlLimit) return;

      if (jobId && !await isJobActive(jobId)) return;

      const listingUrl = suggestion.url;
      const listingCategory = extractCategoryFromUrl(listingUrl);
      
      console.log(`[Discovery] Suggestion ${index + 1}/${suggestions.length}: ${suggestion.title}`);

      const remaining = urlLimit - allProfiles.size;
      if (remaining <= 0) return;

      const profiles = await extractProfilesFromListing(listingUrl, Math.min(remaining, 500), browser, jobId, listingCategory || undefined);
      profiles.forEach(url => allProfiles.add(url));
    }));

    await Promise.all(tasks);
  } finally {
    await browser.close();
  }

  return Array.from(allProfiles);
}

export async function discoverUrls(keyword: string, location: string, leadsLimit: number = 100, jobId?: number): Promise<number> {
  const cleanKeyword = keyword.trim();
  const cleanLocation = location.trim();
  console.log(`[Discovery] Starting for "${cleanKeyword}" in "${cleanLocation}" (leads_limit: ${leadsLimit})`);

  const urlArray = await discoverWithApi(cleanKeyword, cleanLocation, leadsLimit, jobId);
  console.log(`[Discovery] Total ${urlArray.length} profile URLs discovered and queued`);

  return urlArray.length;
}

export async function discoverUrlsAndReturn(keyword: string, location: string, leadsLimit: number = 1000): Promise<string[]> {
  return await discoverWithApi(keyword, location, leadsLimit);
}