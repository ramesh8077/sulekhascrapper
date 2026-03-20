import crypto from 'crypto';
import { ParsedLead } from './parser';
import { SulekhaLead } from '../types';

/**
 * [SC-6] Data Validator and Cleaner.
 */

/**
 * Extracts a candidate category from business name (max 3 words).
 */
/**
 * Extracts a candidate category from business name (max 3 words).
 * Prioritizes service-related keywords over brand names.
 */
function extractCategoryFromTitle(title: string): string {
  const serviceKeywords = [
    // Health & Beauty
    'Hair', 'Beauty', 'Saloon', 'Salon', 'Spa', 'Clinic', 'Hospital', 'Diagnostic', 'Pathology', 'Radiology',
    'Pharmacy', 'Medical', 'Skin', 'Dental', 'Ayurveda', 'Ayurvedic', 'Homeopathic', 'Yoga', 'Fitness', 'Gym',
    // Education
    'University', 'College', 'School', 'Institute', 'Academy', 'Polytechnic', 'Study', 'Centre', 'Center',
    'Coaching', 'Classes', 'Tuition', 'Education', 'Training', 'Learning', 'Library',
    // Professional & Business
    'Advocate', 'Lawyer', 'Accounting', 'Tax', 'Consultant', 'Agency', 'Office', 'Studio', 'Services',
    'Boutique', 'Fashion', 'Makeover', 'Studio', 'Photography', 'Printing', 'Graphics',
    // Home & Logistics
    'Packers', 'Movers', 'Catering', 'Decorators', 'Events', 'Security', 'Couriers', 'Dry', 'Cleaning',
    // Misc
    'NGO', 'Foundation', 'Club', 'Association', 'Trust', 'Society', 'Store', 'Shop', 'Mart'
  ];
  
  const words = title.split(/\s+/);
  
  // Strategy 1: Find a service keyword and take it + trailing words
  // Improved: Check for phrases like "Study Centre" by looking ahead
  for (let i = 0; i < words.length; i++) {
    const cleanWord = words[i].replace(/[^a-zA-Z]/g, '');
    if (serviceKeywords.some(kw => cleanWord.toLowerCase() === kw.toLowerCase())) {
      // If we found something like "University", "Study", or "Centre"
      // Check if the previous word is also a significant part of a category
      let startIdx = i;
      if (i > 0) {
        const prevWord = words[i-1].replace(/[^a-zA-Z]/g, '');
        const multiWordPrefixes = ['Study', 'Education', 'Training', 'Professional', 'Technical', 'Vocational', 'Makeover', 'Beauty', 'Health'];
        if (multiWordPrefixes.some(p => prevWord.toLowerCase() === p.toLowerCase())) {
          startIdx = i - 1;
        }
      }
      // Take up to 3 words starting from startIdx
      return words.slice(startIdx, startIdx + 3).join(' ');
    }
  }

  // Strategy 2: Fallback to first 3 significant words
  const junk = ['and', 'for', 'the', 'with', 'best', 'top', 'near', 'me', 'in', 'at', 'by'];
  const cleanWords = words.filter(w => w.length > 2 && !junk.includes(w.toLowerCase()));
  return cleanWords.slice(0, 3).join(' ');
}

/**
 * Validates and cleans raw parsed data into a SulekhaLead object.
 */
export function validateAndClean(raw: ParsedLead, jobId: number, defaultCategory: string = 'General'): SulekhaLead | null {
  if (!raw.business) return null;

  // Clean mobile: take last 10 digits if it matches Indian mobile pattern
  let cleanMobile = raw.mobile ? raw.mobile.replace(/\D/g, '') : '';
  if (cleanMobile.length > 10) cleanMobile = cleanMobile.slice(-10);
  if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
    // ENFORCEMENT: [C8] skip leads without a valid mobile number as per user request
    return null;
  }

  // Clean pin code: must be exactly 6 digits
  let cleanPin = raw.pin_code ? raw.pin_code.replace(/\D/g, '') : '';
  if (cleanPin.length !== 6) {
    const fromAddress = raw.address?.match(/\b\d{6}\b/)?.[0];
    cleanPin = fromAddress || '';
  }

  // Generate unique key
  const uniqueIdInput = cleanMobile || (raw.business + cleanPin);
  const uniqueKey = crypto.createHash('sha256').update(uniqueIdInput).digest('hex');

  // Logic for final category:
  // [C10] PER USER REQUEST: Prioritize the context category (from listing URL/Job) 
  // over the category parsed from the profile page.
  let finalCategory = '';
  
  if (defaultCategory && defaultCategory !== 'General' && defaultCategory !== 'general') {
    finalCategory = defaultCategory;
  } else {
    finalCategory = raw.category?.trim() || '';
    const lowerBiz = raw.business?.toLowerCase().replace(/[^a-z0-9]/g, '');
    const lowerCat = finalCategory?.toLowerCase().replace(/[^a-z0-9]/g, '');
    
    // If parsed category is missing or too similar to biz name, extract from biz name
    if (!finalCategory || finalCategory.length < 3 || lowerCat === lowerBiz || (lowerCat && lowerBiz?.includes(lowerCat) && lowerCat.length > 5)) {
      finalCategory = extractCategoryFromTitle(raw.business);
    }
    
    if (!finalCategory) finalCategory = 'General';
  }

  // Final constraint: Maximum 3 words as requested by user
  const categoryWords = finalCategory.split(/\s+/).slice(0, 3);
  finalCategory = categoryWords.join(' ');

  return {
    business: raw.business.slice(0, 500),
    mobile: cleanMobile,
    pin_code: cleanPin || '0',
    address: raw.address ? raw.address.slice(0, 1000) : null,
    category: finalCategory.slice(0, 300),
    rating: raw.rating || null,
    reviews_count: raw.reviews_count || 0,
    is_verified: raw.is_verified || false,
    source_url: raw.source_url || '',
    job_id: jobId,
    unique_key: uniqueKey,
  };
}

/**
 * Checks if a link element is likely a honeypot.
 */
export function isVisibleLink(el: any): boolean {
  // Simple check for hidden elements that bot traps use
  const style = el.attribs?.style || '';
  const className = el.attribs?.class || '';
  
  if (style.includes('display:none') || style.includes('visibility:hidden') || style.includes('opacity:0')) {
    return false;
  }
  
  if (className.includes('hidden') || className.includes('honeypot')) {
    return false;
  }

  return true;
}
