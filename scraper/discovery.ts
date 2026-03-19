import axios from 'axios';
import { chromium } from 'playwright';
import { addUrlsToQueue } from './urlQueue';
import { pool } from '../lib/mysqlPool';
import { CONFIG } from '../config';

const UA = {
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
    'Accept': 'application/json',
    'Accept-Language': 'en-US,en;q=0.5',
    'Referer': 'https://www.sulekha.com/',
  },
  timeout: 30000
};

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
    await page.goto(listingUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(1000);

    let links = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('a[href*="/profile/"], a[href*="contact-address"]'))
        .map(a => (a as HTMLAnchorElement).href)
        .filter(href => !href.includes('list-your-business') && !href.includes('collateral'));
    });

    links.forEach(link => { if (allProfileUrls.size < limit) allProfileUrls.add(link); });

    const firstBatch = Array.from(allProfileUrls);
    if (firstBatch.length > 0) {
      await addUrlsToQueue(firstBatch, false, category);
      firstBatch.forEach(u => queuedUrls.add(u));
      console.log(`[Discovery] Queued first batch: ${firstBatch.length} profiles from ${listingUrl}`);
    }

    let clickCount = 0;
    const maxClicks = Math.ceil(limit / 10);

    while (clickCount < maxClicks && allProfileUrls.size < limit) {
      if (jobId) {
        const [rows]: any = await pool.query(
          'SELECT leads_collected, leads_limit FROM scraping_jobs WHERE id = ?', [jobId]
        );
        if (rows.length > 0 && rows[0].leads_limit > 0 && rows[0].leads_collected >= rows[0].leads_limit) {
          break;
        }
      }

      const viewMoreBtn = await page.$(
        'a:has-text("View More"), button:has-text("View More"), ' +
        'a:has-text("Load More"), button:has-text("Load More"), ' +
        'a:has-text("Show More"), button:has-text("Show More"), ' +
        '.view-more, .load-more, .show-more, ' +
        '[id*="viewmore"], [id*="loadmore"], [class*="viewmore"], [class*="loadmore"]'
      );

      if (!viewMoreBtn) break;

      try {
        await viewMoreBtn.scrollIntoViewIfNeeded();
        await viewMoreBtn.click();
        clickCount++;
        await page.waitForTimeout(1000 + Math.random() * 500);
      } catch { break; }

      links = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('a[href*="/profile/"]'))
          .map(a => (a as HTMLAnchorElement).href);
      });

      const newUrls: string[] = [];
      links.forEach(link => {
        if (!queuedUrls.has(link) && allProfileUrls.size < limit) {
          allProfileUrls.add(link);
          newUrls.push(link);
        }
      });

      if (newUrls.length > 0) {
        await addUrlsToQueue(newUrls, false, category);
        newUrls.forEach(u => queuedUrls.add(u));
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

  console.log(`[Discovery] Sabse pehle search suggestions fetch ho gayi hain (${suggestions.length}).`);
  console.log(`[Discovery] Ab ek-ek karke suggestions select karenge (Sequential processing).`);

  const allProfiles: Set<string> = new Set();
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });

  try {
    let index = 1;
    for (const suggestion of suggestions) {
      if (allProfiles.size >= urlLimit) break;

      if (jobId) {
        const [rows]: any = await pool.query(
          'SELECT leads_collected, leads_limit FROM scraping_jobs WHERE id = ?', [jobId]
        );
        if (rows.length > 0 && rows[0].leads_collected >= rows[0].leads_limit) {
          console.log(`[Discovery] Global leads limit reached for job ${jobId}.`);
          break;
        }
      }

      const listingUrl = suggestion.url;
      const listingCategory = extractCategoryFromUrl(listingUrl);
      
      console.log(`\n[Discovery] STEP ${index}: SELECTING SUGGESTION -> ${suggestion.title}`);
      console.log(`[Discovery] Pahla suggest select karna hai, phir doosra... (Status: ${index}/${suggestions.length})`);

      const remaining = urlLimit - allProfiles.size;
      const profiles = await extractProfilesFromListing(listingUrl, remaining, browser, jobId, listingCategory || undefined);
      profiles.forEach(url => allProfiles.add(url));

      index++;
      await new Promise(r => setTimeout(r, 2000));
    }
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