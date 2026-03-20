import * as cheerio from 'cheerio';

/**
 * [SC-5] HTML Parser using Cheerio with 4 fallback strategies.
 */

export interface ParsedLead {
  business: string | null;
  mobile: string | null;
  address: string | null;
  pin_code: string | null;
  category: string | null;
  rating?: string | null;
  reviews_count?: number | null;
  is_verified?: boolean;
  source_url: string | null;
}

/**
 * Main parse function that iterates through strategies.
 */
export function parseSulekhaPage(html: string, url: string): ParsedLead | null {
  const $ = cheerio.load(html);
  let result: ParsedLead | null = null;
  
  // Strategy 1: JSON-LD (Most reliable)
  if (!result) {
    const s1 = parseStrategy1($);
    if (s1 && s1.business && s1.address) result = { ...s1, source_url: url } as any;
  }

  // Strategy 7: New Premium UI (high priority fallback)
  if (!result) {
    const s7 = parseStrategy7($);
    if (s7 && s7.business && s7.address) result = { ...s7, source_url: url } as any;
  }

  // Strategy 6: Contact-address page (NEW - high priority)
  if (!result) {
    const s6 = parseStrategy6($);
    if (s6 && s6.business) result = { ...s6, source_url: url } as any;
  }

  // Strategy 5: Profile page layout
  if (!result) {
    const s5 = parseStrategy5($);
    if (s5 && s5.business) result = { ...s5, source_url: url } as any;
  }

  // Strategy 2: CSS V1
  if (!result) {
    const s2 = parseStrategy2($);
    if (s2 && s2.business) result = { ...s2, source_url: url } as any;
  }

  // Strategy 3: CSS V2
  if (!result) {
    const s3 = parseStrategy3($);
    if (s3 && s3.business) result = { ...s3, source_url: url } as any;
  }

  // Strategy 4: Microdata
  if (!result) {
    const s4 = parseStrategy4($);
    if (s4 && s4.business) result = { ...s4, source_url: url } as any;
  }

  // Catch-all: If still no business name, try generic h1 or title
  if (!result) {
    const business = $('h1').first().text().trim() || $('title').text().split('|')[0].trim();
    if (business && business.length > 3 && !business.includes('Sulekha')) {
      const mobile = $('a[href^="tel:"]').first().attr('href')?.replace('tel:', '').trim();
      const address = $('.locality, [itemprop="address"], .address').first().text().trim();
      const category = extractCategory($);
      const pin_code = extractPinCode(address) || extractPinCode($.text()) || '0';
      
      const rating = $('[itemprop="ratingValue"], .rating-value, .biz-rating').first().text().trim() || null;
      const reviews_text = $('[itemprop="reviewCount"], .review-count, .reviews').first().text().trim();
      const reviews_count = parseInt(reviews_text.replace(/\D/g, '') || '0', 10) || null;

      result = { business, mobile, address, category, pin_code, rating, reviews_count, source_url: url } as any;
    }
  }

  // Final check: if mobile is masked, treat as null so it gets skipped by validator
  if (result && isMaskedPhone(result.mobile)) {
    result.mobile = null;
  }

  // FINAL ENHANCEMENT: Extract is_verified and source_url if we have a result
  if (result) {
    result.source_url = url;
    result.is_verified = isVerified($);
  }

  return result;
}

/**
 * Helper to extract category from various fallback sources.
 */
function extractCategory($: cheerio.CheerioAPI): string | null {
  // 1. Breadcrumbs (Most accurate)
  const breadcrumb = $('.breadcrumb, .breadcrumb-list, [class*="breadcrumb"], .b-crumb')
    .find('li')
    .map((_, el) => {
      // Get the most specific text (usually in the link or span)
      const link = $(el).find('a, span').last().text().trim();
      return link || $(el).text().trim();
    })
    .get()
    .filter(text => text && text.length > 1 && !['Home', 'Cities', 'Sulekha'].includes(text));
  
  if (breadcrumb.length >= 2) {
    // If we have City > Category > Biz, return Category
    return breadcrumb[breadcrumb.length - 2];
  }

  // 2. Meta Keywords
  const metaKeywords = $('meta[name="keywords"]').attr('content');
  if (metaKeywords) {
    const firstKeyword = metaKeywords.split(',')[0].trim();
    if (firstKeyword.length > 3 && !firstKeyword.includes('Sulekha')) return firstKeyword;
  }

  // 3. Meta Description (Split and take first generic part)
  const metaDesc = $('meta[name="description"]').attr('content');
  if (metaDesc) {
    const parts = metaDesc.split(',');
    if (parts.length > 1) {
      const secondPart = parts[1].trim();
      if (secondPart.length > 3 && secondPart.length < 50) return secondPart;
    }
  }

  return null;
}

/**
 * Checks if a phone number string is masked (e.g. contains asterisks).
 */
function isMaskedPhone(phone: string | null): boolean {
  if (!phone) return false;
  return phone.includes('*') || phone.toLowerCase().includes('masked') || /\d\*+/.test(phone);
}

/**
 * Searches for a 6-digit Indian pin code in any text string.
 */
function extractPinCode(text: string): string | null {
  if (!text) return null;
  // Indian pin codes are 6 digits, usually starting with 1-8
  // We use a lookbehind to ensure we don't pick up CSS hex codes like #666667
  // Node 18+ (tested in environment) supports lookbehind.
  // We also check for '333333' or '000000' and skip them.
  const regex = /(?<![#a-zA-Z0-9])\b[1-8]\d{5}\b/g;
  const matches = text.match(regex);
  if (!matches) return null;
  
  for (const m of matches) {
    if (m !== '333333' && m !== '000000') return m;
  }
  return matches[matches.length - 1]; // Often the one in the address footer is more accurate
}

function parseStrategy1($: cheerio.CheerioAPI): Partial<ParsedLead> | null {
  const ldJson = $('script[type="application/ld+json"]');
  let result: Partial<ParsedLead> | null = null;

  ldJson.each((_, el) => {
    try {
      const data = JSON.parse($(el).html() || '{}');
      
      // Collect ALL LocalBusiness and Organization entries
      const candidates: any[] = [];
      const collectBusinessEntities = (obj: any): void => {
        if (!obj || typeof obj !== 'object') return;
        
        if ((obj['@type'] === 'LocalBusiness' || obj['@type'] === 'Organization') && obj.name) {
          candidates.push(obj);
        }
        
        if (Array.isArray(obj)) {
          for (const item of obj) collectBusinessEntities(item);
        } else if (obj['@graph'] && Array.isArray(obj['@graph'])) {
          collectBusinessEntities(obj['@graph']);
        } else {
          for (const key in obj) {
            if (typeof obj[key] === 'object') collectBusinessEntities(obj[key]);
          }
        }
      };

      collectBusinessEntities(data);

      // Prioritize: LocalBusiness with aggregateRating > LocalBusiness > Organization with aggregateRating > Organization
      const businessObj = 
        candidates.find(c => c['@type'] === 'LocalBusiness' && c.aggregateRating) ||
        candidates.find(c => c['@type'] === 'LocalBusiness') ||
        candidates.find(c => c['@type'] === 'Organization' && c.aggregateRating) ||
        candidates.find(c => c['@type'] === 'Organization' && c.telephone) ||
        null;

      if (businessObj) {
        const rating = businessObj.aggregateRating?.ratingValue ?? null;
        const reviews_count = parseInt(String(businessObj.aggregateRating?.reviewCount || '0'), 10) || null;
        
        result = {
          business: businessObj.name,
          mobile: businessObj.telephone,
          address: typeof businessObj.address === 'string' ? businessObj.address : businessObj.address?.streetAddress,
          pin_code: businessObj.address?.postalCode || extractPinCode(typeof businessObj.address === 'string' ? businessObj.address : (businessObj.address?.streetAddress || '')),
          category: extractCategory($) || businessObj.address?.addressLocality || null,
          rating: rating != null ? String(rating) : null,
          reviews_count,
        };
      }
    } catch (e) {
      console.warn('[Parser] Strategy 1 error:', (e as Error).message);
    }
  });

  return result;
}

/**
 * Helper to extract rating from various fallback sources.
 */
function extractRating($: cheerio.CheerioAPI): string | null {
  const selectors = [
    '[itemprop="ratingValue"]',
    '.rating-value',
    '.biz-rating',
    '.rating-star-icon + span',
    '.text-2xl.font-bold',
    '.font-bold.text-white.text-2xl' // For premium profiles
  ];
  
  for (const s of selectors) {
    const rating = $(s).first().text().trim();
    if (rating && /^\d(\.\d)?$/.test(rating)) return rating;
  }

  // Fallback: look for generic rating pattern in text
  const bodyText = $.text();
  const match = bodyText.match(/(\d\.\d)\/\s*5\s*ratings/i);
  if (match) return match[1];

  return null;
}

/**
 * Helper to extract reviews count from various fallback sources.
 */
function extractReviewsCount($: cheerio.CheerioAPI): number | null {
  const selectors = [
    '[itemprop="reviewCount"]',
    '.review-count',
    '.reviews',
    'a[href*="/reviews"]',
    '.text-white + div:contains("Reviews")',
    '.lucide-star + span + span'
  ];

  for (const s of selectors) {
    const reviews_text = $(s).first().text().trim();
    if (reviews_text) {
      const match = reviews_text.match(/\d+/);
      if (match) return parseInt(match[0], 10);
    }
  }

  // Final fallback: body text scan for "18 Reviews" or "18 Ratings"
  const bodyText = $.text();
  const match = bodyText.match(/(\d+)\s+(Reviews|Ratings|Reviewers)/i);
  if (match) return parseInt(match[1], 10);

  return null;
}

/**
 * Helper to extract verified status from various fallback sources.
 */
function isVerified($: cheerio.CheerioAPI): boolean {
  const verifiedText = $.text().toLowerCase();
  if (verifiedText.includes('sulekha verified')) return true;
  
  const verifiedBadge = $('.icon-verified, .svg-verified, [title*="Verified"], [alt*="Verified"]').length > 0;
  if (verifiedBadge) return true;

  return false;
}

function parseStrategy2($: cheerio.CheerioAPI): Partial<ParsedLead> | null {
  const business = $('h1.business-name, .biz-name').first().text().trim();
  const mobile = $('a[href^="tel:"]').attr('href')?.replace('tel:', '').trim();
  const address = $('.full-address, .address-info').text().trim();
  const category = $('.category-tag, .biz-category').map((_, el) => $(el).text()).get().join(', ') || extractCategory($);
  
  const pin_code = extractPinCode(address) || extractPinCode($.text());
  const rating = extractRating($);
  const reviews_count = extractReviewsCount($);

  return business ? { business, mobile, address, category, pin_code, rating, reviews_count } : null;
}

function parseStrategy3($: cheerio.CheerioAPI): Partial<ParsedLead> | null {
  const business = $('title').text().split('|')[0].trim();
  const mobile = $('.contact-number').first().text().trim();
  const address = $('.loc-info').text().trim();
  const pin_code = extractPinCode(address) || extractPinCode($.text());
  const category = extractCategory($);
  const rating = extractRating($);
  const reviews_count = extractReviewsCount($);

  return business && (mobile || address) ? { business, mobile, address, pin_code, category, rating, reviews_count } : null;
}

function parseStrategy4($: cheerio.CheerioAPI): Partial<ParsedLead> | null {
  const business = $('[itemprop="name"]').first().text().trim();
  const mobile = $('[itemprop="telephone"]').first().text().trim();
  const address = $('[itemprop="address"]').text().trim();
  const pin_code = $('[itemprop="postalCode"]').text().trim() || extractPinCode(address) || extractPinCode($.text());
  const category = $('[itemprop="category"]').first().text().trim() || extractCategory($);
  const rating = extractRating($);
  const reviews_count = extractReviewsCount($);
  const is_verified = isVerified($);

  return business ? { business, mobile, address, pin_code, category, rating, reviews_count, is_verified } : null;
}

// Strategy 5: Profile page layout
function parseStrategy5($: cheerio.CheerioAPI): Partial<ParsedLead> | null {
  const business = $('h1.title-primary').first().text().trim()
    || $('[business-name]').attr('business-name')?.trim();
  
  if (!business || business.includes('?') || business.length < 3) return null;

  const mobile = $('a[href^="tel:"]').first().attr('href')?.replace('tel:', '').trim();
  
  const locality = $('.locality').first().text().trim();
  const address = locality || '';
  const pin_code = extractPinCode(address) || extractPinCode($.text());
  const category = extractCategory($);
  const rating = extractRating($);
  const reviews_count = extractReviewsCount($);
  const is_verified = isVerified($);

  return business ? { business, mobile, address, pin_code, category, rating, reviews_count, is_verified } : null;
}

// Strategy 6: Contact-address page (business-name attribute + tel links)
function parseStrategy6($: cheerio.CheerioAPI): Partial<ParsedLead> | null {
  // Get business name from attribute first (most accurate)
  let business = $('[business-name]').attr('business-name')?.trim();
  
  // Fallback to h1.title-primary
  if (!business) {
    business = $('h1.title-primary').first().text().trim();
  }

  // Skip if business name looks like a FAQ question
  if (!business || business.includes('?') || business.includes('working hours') || business.includes('landmark') || business.length < 3) {
    return null;
  }

  // Get first tel: link as phone
  const mobile = $('a[href^="tel:"]').first().attr('href')?.replace('tel:', '').trim();

  // Get address from locality
  const address = $('.locality').first().text().trim()
    || $('[itemprop="address"]').text().trim();
  const pin_code = extractPinCode(address) || extractPinCode($.text());
  const category = extractCategory($);
  const rating = extractRating($);
  const reviews_count = extractReviewsCount($);

  return business ? { business, mobile, address, pin_code, category, rating, reviews_count } : null;
}

// Strategy 7: New Premium UI (targeting text-white address and map-pin icon)
function parseStrategy7($: cheerio.CheerioAPI): Partial<ParsedLead> | null {
  const business = $('h1.title-primary').first().text().trim() || $('h1').first().text().trim();
  const mobile = $('a[href^="tel:"]').first().attr('href')?.replace('tel:', '').trim();
  
  // Target the specific "Address" container seen in the screenshot
  let address = '';
  
  // Try finding header by text "Address"
  const addressHeaders = $('div, span, h2, h3').filter((_, el) => {
    const t = $(el).text().trim().toLowerCase();
    return t === 'address' || t === 'contact address';
  });

  if (addressHeaders.length > 0) {
    address = addressHeaders.first().next().text().trim();
  }
  
  // Fallback: look for text next to the map-pin icon
  if (!address) {
    const mapPin = $('.lucide-map-pin, .icon-map-pin').first();
    if (mapPin.length > 0) {
      address = mapPin.closest('div').text().trim();
      if (!address || address.length < 5) {
        address = mapPin.parent().text().trim();
      }
    }
  }

  // Final fallback: any div with text-white near the top/middle
  if (!address) {
    address = $('.text-white').filter((_, el) => $(el).text().length > 10 && $(el).text().includes(',')).first().text().trim();
  }

  const pin_code = extractPinCode(address) || extractPinCode($.text());
  const category = extractCategory($);
  const rating = extractRating($);
  const reviews_count = extractReviewsCount($);

  return business ? { business, mobile, address, pin_code, category, rating, reviews_count } : null;
}
