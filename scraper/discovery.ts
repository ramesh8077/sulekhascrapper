// import axios from 'axios';
// import { parseStringPromise } from 'xml2js';
// import { chromium } from 'playwright';
// import { addUrlsToQueue } from './urlQueue';
// import { CONFIG } from '../config';

// const UA = {
//   headers: {
//     'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
//     'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
//     'Accept-Language': 'en-US,en;q=0.5',
//   },
//   timeout: 30000
// };

// function slugify(text: string): string {
//   return text.toLowerCase().trim()
//     .replace(/[^\w\s-]/g, '')
//     .replace(/[\s_-]+/g, '-')
//     .replace(/^-+|-+$/g, '');
// }

// const SITEMAP_LIST: string[] = [
//   'home-private-tuitions', 'packers-and-movers', 'packers-and-movers-city',
//   'packers-and-movers-locality', 'ls-catering-services-city', 'ls-catering-services-locality',
//   'ls-playschools-city', 'ls-playschools-locality', 'ac-dealers', 'ac-design-consultants',
//   'ac-rentals', 'ac-services', 'ac-spare-parts-dealers', 'advertising-agencies',
//   'advocates-lawyers', 'air-compressor-dealers', 'air-compressor-repair-services',
//   'air-curtain-dealers', 'architects', 'artists-on-hire', 'asset-management-software-dealers',
//   'astrologers', 'bank-insurance-exam-coaching', 'battery-dealers', 'battery-rentals',
//   'battery-repair-services', 'bike-service-centers', 'borewell-contractors',
//   'building-consultants-contractors', 'cameras-for-sale', 'cargo-shipping-agents',
//   'catering-services', 'chartered-accountant', 'cleaning-services', 'cloud-computing-training',
//   'college-university-tuitions', 'competitive-exam-coaching', 'comptia-training',
//   'computer-dealers', 'computer-rentals', 'computer-repair-services', 'computer-software-dealers',
//   'corporate-gift-dealers', 'corporate-gifts-printing', 'corporate-internet-service-providers',
//   'corporate-training-providers', 'cost-accountants', 'curtains-blinds-dealers',
//   'cyber-security-training', 'database-training', 'data-science-business-analytics-training',
//   'dermatologists', 'designing-tools-training', 'direct-to-home-dth-services',
//   'distance-education', 'domestic-help-services', 'drivers', 'education-training',
//   'electricians', 'elevator-installation-maintenance-services', 'enterprise-software-training',
//   'entrance-exam-coaching', 'epabx-dealers-services-rentals', 'event-decorators',
//   'event-equipment-rentals', 'event-organisers', 'event-wedding-hub',
//   'finance-accounting-tuitions', 'fire-fighting-equipment-dealers',
//   'foreign-exchange-money-transfer-services', 'furniture-dealers-rentals-services',
//   'gate-coaching', 'generator-dealers', 'generator-rentals', 'generator-repair-services',
//   'generators-on-hire', 'government-exams-coaching', 'gynecologists-obstetricians',
//   'hair-transplant-surgeons', 'health-fitness', 'hobby', 'home-appliance-rentals',
//   'home-appliance-repair-services', 'home-electronics-appliances-dealers', 'home-improvement',
//   'homeopathy-doctors', 'homeopathy-health-centers', 'home-services', 'hotels',
//   'housekeeping-services', 'insurance', 'interior-designers-decorators-city',
//   'interior-designers-decorators-locality', 'internet-service-providers',
//   'inverter-dealers-services-rentals', 'iso-consultants',
//   'it-administration-architecture-training', 'it-hardware-networking-training',
//   'it-programming-languages-training', 'it-projects-training', 'job-training',
//   'language-training', 'Legal-financial-services', 'loans', 'marriage-hall-rentals',
//   'massage-centres', 'mobile-app-development-training', 'mobile-phone-dealers',
//   'mobile-phone-services', 'modular-kitchen-dealers', 'new-car-dealers',
//   'new-motor-cycle-dealers', 'office-other-services', 'old-age-homes', 'oracle-training',
//   'overseas-education', 'packaging-material-suppliers', 'packed-food-services',
//   'painting-contractors', 'party-banquet-hall-rentals', 'passport-agents', 'pest-control',
//   'photocopier-dealers', 'photocopier-rentals', 'photocopiers-dealers', 'photocopiers-services',
//   'photographers-videographers', 'placement-consultancies', 'playschools', 'printer-dealers',
//   'printing-services', 'project-management-certification-training', 'projector-dealers',
//   'projector-rentals', 'projector-services', 'psychometric-testing-centers',
//   'quality-management-training', 'roofing-contractors', 'sap-training',
//   'scanner-repairs-services', 'school-tuitions', 'security-guards', 'security-system-dealers',
//   'security-system-rentals', 'server-rentals', 'sign-board-agencies',
//   'software-development-services', 'solar-product-dealers-services', 'study-abroad',
//   'tablet-services', 'telecom-datacom-training', 'tour-operators', 'translators-interpreters',
//   'transporters', 'travel-agents', 'travel-hub', 'ups-dealers', 'ups-rentals', 'ups-services',
//   'used-computer-dealers', 'used-photocopier-dealers', 'vastu-consultants', 'vehicle-rentals',
//   'vending-machine-dealers', 'vending-machine-rentals', 'vending-machine-repair-services',
//   'video-audio-conferencing-system-dealers', 'visa-consultants', 'waterproofing-contractors',
//   'water-purifier-dealers', 'water-purifier-services',
//   'water-tank-repair-maintenance-services', 'web-design-and-development',
//   'web-technologies-training', 'weighing-scale-dealers', 'australia-education-consultants',
//   'germany-education-consultants', 'ireland-education-consultants',
//   'overseas-education-consultants', 'uk-education-consultants', 'usa-education-consultants',
// ];

// function findBestSitemap(keyword: string): string | null {
//   const slug = slugify(keyword);
//   const words = slug.split('-');

//   const exact = SITEMAP_LIST.find(name => name === slug);
//   if (exact) return `${CONFIG.SULEKHA.baseUrl}/sitemap/${exact}.xml`;

//   const contains = SITEMAP_LIST.filter(name => name.includes(slug));
//   if (contains.length > 0) {
//     contains.sort((a, b) => a.length - b.length);
//     return `${CONFIG.SULEKHA.baseUrl}/sitemap/${contains[0]}.xml`;
//   }

//   const wordMatch = SITEMAP_LIST.filter(name =>
//     words.some(word => word.length >= 3 && name.includes(word))
//   );
//   if (wordMatch.length > 0) {
//     wordMatch.sort((a, b) => a.length - b.length);
//     return `${CONFIG.SULEKHA.baseUrl}/sitemap/${wordMatch[0]}.xml`;
//   }

//   return null;
// }

// /**
//  * Launches Playwright, clicks "View More" repeatedly, extracts profile URLs.
//  */
// async function extractProfilesWithPlaywright(listingUrl: string, limit: number): Promise<string[]> {
//   const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
//   const context = await browser.newContext({
//     userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
//     viewport: { width: 1366, height: 768 },
//   });

//   const profileUrls: Set<string> = new Set();

//   try {
//     const page = await context.newPage();
//     await page.goto(listingUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
//     await page.waitForTimeout(2000);

//     let clickCount = 0;
//     const maxClicks = Math.ceil(limit / 10);

//     while (clickCount < maxClicks) {
//       const viewMoreBtn = await page.$(
//         'a:has-text("View More"), button:has-text("View More"), ' +
//         'a:has-text("Load More"), button:has-text("Load More"), ' +
//         'a:has-text("Show More"), button:has-text("Show More"), ' +
//         '.view-more, .load-more, .show-more, ' +
//         '[id*="viewmore"], [id*="loadmore"], [class*="viewmore"], [class*="loadmore"]'
//       );

//       if (!viewMoreBtn) {
//         console.log(`[Discovery] No more "View More" button after ${clickCount} clicks.`);
//         break;
//       }

//       try {
//         await viewMoreBtn.scrollIntoViewIfNeeded();
//         await viewMoreBtn.click();
//         clickCount++;
//         console.log(`[Discovery] Clicked "View More" (${clickCount}/${maxClicks})`);
//         await page.waitForTimeout(2000 + Math.random() * 1000);
//       } catch {
//         console.log(`[Discovery] View More click failed, stopping.`);
//         break;
//       }
//     }

//     const links = await page.evaluate(() => {
//       return Array.from(document.querySelectorAll('a[href*="/profile/"]'))
//         .map(a => (a as HTMLAnchorElement).href);
//     });

//     links.forEach(link => {
//       if (profileUrls.size < limit) profileUrls.add(link);
//     });
//   } catch (err: any) {
//     console.error(`[Discovery] Playwright failed: ${err.message}`);
//   } finally {
//     await browser.close();
//   }

//   return Array.from(profileUrls);
// }

// export async function discoverUrls(keyword: string, location: string, limit: number = 10): Promise<number> {
//   console.log(`[Discovery] Sitemap discovery for "${keyword}" in "${location}"`);

//   const categorySlug = slugify(keyword);
//   const citySlug = slugify(location);
//   let cityListingUrl: string | null = null;

//   // Step 1: Try sitemap match
//   const bestMatch = findBestSitemap(keyword);

//   if (bestMatch) {
//     console.log(`[Discovery] Matched "${keyword}" → ${bestMatch}`);
//     try {
//       const { data: catXml } = await axios.get(bestMatch, UA);
//       const catParsed = await parseStringPromise(catXml);

//       if (catParsed?.urlset?.url) {
//         const listingUrls: string[] = catParsed.urlset.url.map((u: any) => u.loc[0]);
//         cityListingUrl = listingUrls.find(url => {
//           const lastPart = url.split('/').pop()?.replace(/\/$/, '') || '';
//           return lastPart === citySlug || lastPart.includes(citySlug);
//         }) || null;
//       }
//     } catch (err: any) {
//       console.warn(`[Discovery] Sitemap fetch failed: ${err.message}`);
//     }
//   }

  
//  // Step 2: Fallback — try direct URL patterns
//   if (!cityListingUrl) {
//     const variations = [
//       `${CONFIG.SULEKHA.baseUrl}/${categorySlug}/${citySlug}`,
//       `${CONFIG.SULEKHA.baseUrl}/${categorySlug}s/${citySlug}`,
//       `${CONFIG.SULEKHA.baseUrl}/${categorySlug}-services/${citySlug}`,
//       `${CONFIG.SULEKHA.baseUrl}/${categorySlug}s-services/${citySlug}`,
//     ];

//     for (const directUrl of variations) {
//       console.log(`[Discovery] Trying direct URL: ${directUrl}`);
//       try {
//         const res = await axios.get(directUrl, { ...UA, maxRedirects: 0, validateStatus: (s) => s < 400 });
//         if (res.status === 200 && res.data.length > 2000) {
//           cityListingUrl = directUrl;
//           console.log(`[Discovery] Direct URL works: ${directUrl}`);
//           break;
//         }
//       } catch {}
//     }
//   }
//   if (!cityListingUrl) {
//     console.warn(`[Discovery] No listing page found for "${keyword}" in "${location}"`);
//     return 0;
//   }

//   // Step 3: Playwright — extract profiles with View More clicking
//   console.log(`[Discovery] Fetching listing page: ${cityListingUrl}`);
//   const urlArray = await extractProfilesWithPlaywright(cityListingUrl, limit);
//   console.log(`[Discovery] Found ${urlArray.length} profile URLs`);

//   if (urlArray.length > 0) {
//     return await addUrlsToQueue(urlArray, true);
//   }
//   return 0;
// }

// export async function discoverUrlsAndReturn(keyword: string, location: string, limit: number = 1000): Promise<string[]> {
//   const categorySlug = slugify(keyword);
//   const citySlug = slugify(location);
//   let cityListingUrl: string | null = null;

//   const bestMatch = findBestSitemap(keyword);

//   if (bestMatch) {
//     try {
//       const { data: catXml } = await axios.get(bestMatch, UA);
//       const catParsed = await parseStringPromise(catXml);

//       if (catParsed?.urlset?.url) {
//         const listingUrls: string[] = catParsed.urlset.url.map((u: any) => u.loc[0]);
//         cityListingUrl = listingUrls.find(url => {
//           const lastPart = url.split('/').pop()?.replace(/\/$/, '') || '';
//           return lastPart === citySlug || lastPart.includes(citySlug);
//         }) || null;
//       }
//     } catch {}
//   }

// // Step 2: Fallback — try direct URL patterns
//   if (!cityListingUrl) {
//     const variations = [
//       `${CONFIG.SULEKHA.baseUrl}/${categorySlug}/${citySlug}`,
//       `${CONFIG.SULEKHA.baseUrl}/${categorySlug}s/${citySlug}`,          // plural: plumber → plumbers
//       `${CONFIG.SULEKHA.baseUrl}/${categorySlug}-services/${citySlug}`,  // plumber-services
//       `${CONFIG.SULEKHA.baseUrl}/${categorySlug}s-services/${citySlug}`, // plumbers-services
//     ];

//     for (const directUrl of variations) {
//       console.log(`[Discovery] Trying direct URL: ${directUrl}`);
//       try {
//         const res = await axios.get(directUrl, { ...UA, maxRedirects: 0, validateStatus: (s) => s < 400 });
//         if (res.status === 200 && res.data.length > 2000) {
//           cityListingUrl = directUrl;
//           console.log(`[Discovery] Direct URL works: ${directUrl}`);
//           break;
//         }
//       } catch {}
//     }
//   }
//   if (!cityListingUrl) return [];

//   return await extractProfilesWithPlaywright(cityListingUrl, limit);
// }




















import axios from 'axios';
import { chromium } from 'playwright';
import { addUrlsToQueue } from './urlQueue';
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

/**
 * Step 1: Get cityId from Sulekha API
 */
async function getCityId(cityName: string): Promise<{ cityId: number; citySlug: string } | null> {
  try {
    const { data } = await axios.get(
      `https://azsearch.sulekha.com/api/search/city-locality?query=${encodeURIComponent(cityName)}`,
      UA
    );
    if (data.result && data.result.length > 0) {
      const city = data.result.find((r: any) =>
        r.type === 'Location' && r.cityName.toLowerCase() === cityName.toLowerCase()
      ) || data.result[0];

      console.log(`[Discovery] City found: ${city.cityName} (ID: ${city.cityId}, Slug: ${city.cityUrl})`);
      return { cityId: city.cityId, citySlug: city.cityUrl };
    }
  } catch (err: any) {
    console.warn(`[Discovery] City lookup failed: ${err.message}`);
  }
  return null;
}

/**
 * Step 2: Get all suggestion URLs from Sulekha search API
 */
async function getSuggestionUrls(keyword: string, citySlug: string, cityId: number): Promise<string[]> {
  try {
    const { data } = await axios.get(
      `https://azsearch.sulekha.com/api/search/home-common-search-v2?cityName=${encodeURIComponent(citySlug)}&query=${encodeURIComponent(keyword)}&cityId=${cityId}&wt=json`,
      UA
    );

    if (!data.result || data.result.length === 0) return [];

    const urls = data.result
      .map((item: any) => item.url)
      .filter((url: string) => url && url.length > 0 && url.includes('sulekha.com'));

    console.log(`[Discovery] Suggestions found:`);
    data.result.forEach((item: any) => {
      console.log(`  - ${item.title?.[0] || 'Unknown'} → ${item.url || 'No URL'}`);
    });

    return urls;
  } catch (err: any) {
    console.warn(`[Discovery] Search API failed: ${err.message}`);
  }
  return [];
}

/**
 * Step 3: Visit listing URL, click "View More", extract profile URLs
 */
async function extractProfilesFromListing(listingUrl: string, limit: number): Promise<string[]> {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
    viewport: { width: 1366, height: 768 },
  });

  const profileUrls: Set<string> = new Set();

  try {
    const page = await context.newPage();
    await page.goto(listingUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(2000);

    // Click "View More" repeatedly
    let clickCount = 0;
    const maxClicks = Math.ceil(limit / 10);

    while (clickCount < maxClicks) {
      const viewMoreBtn = await page.$(
        'a:has-text("View More"), button:has-text("View More"), ' +
        'a:has-text("Load More"), button:has-text("Load More"), ' +
        'a:has-text("Show More"), button:has-text("Show More"), ' +
        '.view-more, .load-more, .show-more, ' +
        '[id*="viewmore"], [id*="loadmore"], [class*="viewmore"], [class*="loadmore"]'
      );

      if (!viewMoreBtn) {
        console.log(`[Discovery] No more "View More" after ${clickCount} clicks on ${listingUrl}`);
        break;
      }

      try {
        await viewMoreBtn.scrollIntoViewIfNeeded();
        await viewMoreBtn.click();
        clickCount++;
        console.log(`[Discovery] Clicked "View More" (${clickCount}/${maxClicks})`);
        await page.waitForTimeout(2000 + Math.random() * 1000);
      } catch { break; }
    }

    // Extract profile URLs
    const links = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('a[href*="/profile/"]'))
        .map(a => (a as HTMLAnchorElement).href);
    });

    links.forEach(link => {
      if (profileUrls.size < limit) profileUrls.add(link);
    });

  } catch (err: any) {
    console.error(`[Discovery] Extraction failed on ${listingUrl}: ${err.message}`);
  } finally {
    await browser.close();
  }

  return Array.from(profileUrls);
}

/**
 * Main discovery: API for suggestions + Playwright for profile extraction
 */
async function discoverWithBrowser(keyword: string, location: string, limit: number): Promise<string[]> {
  // Step 1: Get city ID
  const cityInfo = await getCityId(location);
  if (!cityInfo) {
    console.warn(`[Discovery] City "${location}" not found`);
    return [];
  }

  // Step 2: Get all suggestion URLs from API
  const suggestionUrls = await getSuggestionUrls(keyword, cityInfo.citySlug, cityInfo.cityId);
  if (suggestionUrls.length === 0) {
    console.warn(`[Discovery] No suggestions found for "${keyword}" in "${location}"`);
    return [];
  }

  console.log(`[Discovery] Got ${suggestionUrls.length} listing URLs. Extracting profiles...`);

  // Step 3: Visit each suggestion URL, extract profiles
  const allProfiles: Set<string> = new Set();

  for (const listingUrl of suggestionUrls) {
    if (allProfiles.size >= limit) break;

    const remaining = limit - allProfiles.size;
    console.log(`[Discovery] Extracting from: ${listingUrl} (need ${remaining} more)`);

    const profiles = await extractProfilesFromListing(listingUrl, remaining);
    profiles.forEach(url => allProfiles.add(url));

    console.log(`[Discovery] Total profiles so far: ${allProfiles.size}`);

    // Small delay between listing pages
    await new Promise(r => setTimeout(r, 2000));
  }

  return Array.from(allProfiles);
}

export async function discoverUrls(keyword: string, location: string, limit: number = 10): Promise<number> {
  console.log(`[Discovery] Starting discovery for "${keyword}" in "${location}" (limit: ${limit})`);

  const urlArray = await discoverWithBrowser(keyword, location, limit);
  console.log(`[Discovery] Found ${urlArray.length} total profile URLs`);

  if (urlArray.length > 0) {
    return await addUrlsToQueue(urlArray, true);
  }
  return 0;
}

export async function discoverUrlsAndReturn(keyword: string, location: string, limit: number = 1000): Promise<string[]> {
  return await discoverWithBrowser(keyword, location, limit);
}