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
  source_url: string | null;
}

/**
 * Main parse function that iterates through strategies.
 */
export function parseSulekhaPage(html: string, url: string): ParsedLead | null {
  const $ = cheerio.load(html);
  
  // Strategy 1: JSON-LD (Highest accuracy)
  const strategy1 = parseStrategy1($);
  if (strategy1 && strategy1.business) return { ...strategy1, source_url: url } as any;

  // Strategy 2: CSS V1 (Main site layout)
  const strategy2 = parseStrategy2($);
  if (strategy2 && strategy2.business) return { ...strategy2, source_url: url } as any;

  // Strategy 3: CSS V2 (Alternate layout)
  const strategy3 = parseStrategy3($);
  if (strategy3 && strategy3.business) return { ...strategy3, source_url: url } as any;

  // Strategy 4: Microdata
  const strategy4 = parseStrategy4($);
  if (strategy4 && strategy4.business) return { ...strategy4, source_url: url } as any;

  // Strategy 5: Profile Layout (New)
  const strategy5 = parseStrategy5($);
  if (strategy5 && strategy5.business) return { ...strategy5, source_url: url } as any;

  return null;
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

function parseStrategy1($: cheerio.CheerioAPI): Partial<ParsedLead> | null {
  const ldJson = $('script[type="application/ld+json"]');
  let result: Partial<ParsedLead> | null = null;

  ldJson.each((_, el) => {
    try {
      const data = JSON.parse($(el).html() || '{}');
      const items = Array.isArray(data) ? data : [data];
      
      for (const item of items) {
        if (item['@type'] === 'LocalBusiness' || item['@type'] === 'Organization') {
          result = {
            business: item.name,
            mobile: item.telephone,
            address: typeof item.address === 'string' ? item.address : item.address?.streetAddress,
            pin_code: item.address?.postalCode,
            category: extractCategory($) || item.address?.addressLocality || null,
          };
          break;
        }
      }
    } catch (e) {}
  });

  return result;
}

function parseStrategy2($: cheerio.CheerioAPI): Partial<ParsedLead> | null {
  const business = $('h1.business-name, .biz-name').first().text().trim();
  const mobile = $('a[href^="tel:"]').attr('href')?.replace('tel:', '').trim();
  const address = $('.full-address, .address-info').text().trim();
  const category = $('.category-tag, .biz-category').map((_, el) => $(el).text()).get().join(', ') || extractCategory($);
  
  const pin_code = address.match(/\b\d{6}\b/)?.[0] || null;

  return business ? { business, mobile, address, category, pin_code } : null;
}

function parseStrategy3($: cheerio.CheerioAPI): Partial<ParsedLead> | null {
  const business = $('title').text().split('|')[0].trim();
  const mobile = $('.contact-number').first().text().trim();
  const address = $('.loc-info').text().trim();
  const pin_code = address.match(/\b\d{6}\b/)?.[0] || null;
  const category = extractCategory($);

  return business && (mobile || address) ? { business, mobile, address, pin_code, category } : null;
}

function parseStrategy4($: cheerio.CheerioAPI): Partial<ParsedLead> | null {
  const business = $('[itemprop="name"]').first().text().trim();
  const mobile = $('[itemprop="telephone"]').first().text().trim();
  const address = $('[itemprop="address"]').text().trim();
  const pin_code = $('[itemprop="postalCode"]').text().trim() || address.match(/\b\d{6}\b/)?.[0] || null;
  const category = $('[itemprop="category"]').first().text().trim() || extractCategory($);

  return business ? { business, mobile, address, pin_code, category } : null;
}

function parseStrategy5($: cheerio.CheerioAPI): Partial<ParsedLead> | null {
  const business = $('h1').first().text().trim();
  const mobile = $('a[href^="tel:"]').first().attr('href')?.replace('tel:', '').trim();
  
  // Find address by looking for the sibling of the div containing "Address" text
  let address = '';
  $('div').each((_, el) => {
    if ($(el).text().trim() === 'Address') {
      address = $(el).next().text().trim();
    }
  });

  const pin_code = address.match(/\b\d{6}\b/)?.[0] || null;
  const category = extractCategory($);

  return business && (mobile || address) ? { business, mobile, address, pin_code, category } : null;
}
