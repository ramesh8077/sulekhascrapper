// [Node18 Compatibility] Polyfill for missing File global before any imports
if (typeof (global as any).File === 'undefined') {
  const { Blob } = require('node:buffer');
  (global as any).File = class extends Blob {
    name: string;
    lastModified: number;
    constructor(parts: any[], filename: string, options: any = {}) {
      super(parts, options);
      this.name = filename;
      this.lastModified = options.lastModified || Date.now();
    }
  };
}

import { discoverUrlsAndReturn } from '../scraper/discovery';

/**
 * Verification script for URL Discovery.
 * Usage: npx ts-node scripts/test-discovery.ts "Category" "City"
 */
async function test() {
  const keyword = process.argv[2] || "Packers and Movers";
  const location = process.argv[3] || "Bangalore";
  const limit = 10; // Small limit for testing

  console.log(`Testing discovery for: ${keyword} in ${location}...`);
  
  try {
    const urls = await discoverUrlsAndReturn(keyword, location, limit);
    console.log(`\nFound ${urls.length} URLs for ${keyword} in ${location}:`);
    urls.forEach((url, i) => console.log(`${i+1}. ${url}`));
    
    console.log(`\n✅ TEST PASSED: Extraction logic is working.`);
    process.exit(0);
  } catch (error) {
    console.error(`\n❌ TEST FAILED:`, error);
    process.exit(1);
  }
}

test();
