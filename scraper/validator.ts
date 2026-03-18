import crypto from 'crypto';
import { ParsedLead } from './parser';
import { SulekhaLead } from '../types';

/**
 * [SC-6] Data Validator and Cleaner.
 */

/**
 * Validates and cleans raw parsed data into a SulekhaLead object.
 */
export function validateAndClean(raw: ParsedLead, jobId: number, defaultCategory: string = 'General'): SulekhaLead | null {
  if (!raw.business) return null;

  // Clean mobile: take last 10 digits if it matches Indian mobile pattern
  let cleanMobile = raw.mobile ? raw.mobile.replace(/\D/g, '') : '';
  if (cleanMobile.length > 10) cleanMobile = cleanMobile.slice(-10);
  if (!/^[6-9]\d{9}$/.test(cleanMobile)) cleanMobile = '';

  // Clean pin code: must be exactly 6 digits
  let cleanPin = raw.pin_code ? raw.pin_code.replace(/\D/g, '') : '';
  if (cleanPin.length !== 6) {
    const fromAddress = raw.address?.match(/\b\d{6}\b/)?.[0];
    cleanPin = fromAddress || '';
  }

  // Generate unique key [MYSQL TABLE SCHEMA]
  const uniqueIdInput = cleanMobile || (raw.business + cleanPin);
  const uniqueKey = crypto.createHash('sha256').update(uniqueIdInput).digest('hex');

  // Logic for final category: 
  // 1. If parsed category exists and isn't the business name, use it.
  // 2. Otherwise use the defaultCategory (search keyword).
  let finalCategory = raw.category?.trim();
  const lowerBiz = raw.business?.toLowerCase().replace(/[^a-z0-9]/g, '');
  const lowerCat = finalCategory?.toLowerCase().replace(/[^a-z0-9]/g, '');
  
  if (!finalCategory || lowerCat === lowerBiz || (lowerCat && lowerBiz?.includes(lowerCat) && lowerCat.length > 5)) {
    finalCategory = defaultCategory;
  }

  return {
    business: raw.business.slice(0, 500),
    mobile: cleanMobile || null,
    pin_code: cleanPin || null,
    address: raw.address ? raw.address.slice(0, 1000) : null,
    category: finalCategory ? finalCategory.slice(0, 300) : 'General',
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
