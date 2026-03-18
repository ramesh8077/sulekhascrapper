import { fetchWithPlaywright } from '../scraper/fetcher';
import { parseSulekhaPage } from '../scraper/parser';

async function test() {
  const url = 'https://www.sulekha.com/profile/global-indo-financial-services-sector-52-chandigarh';
  console.log(`Testing parser on: ${url}`);
  
  const html = await fetchWithPlaywright(url);
  if (!html) {
    console.error('Failed to fetch HTML');
    return;
  }
  
  console.log(`HTML length: ${html.length}`);
  const parsed = parseSulekhaPage(html, url);
  
  if (parsed) {
    console.log('✅ Parsed successfully:');
    console.log(JSON.stringify(parsed, null, 2));
  } else {
    console.warn('❌ Parser returned null');
    // Save HTML for manual review
    const fs = require('fs');
    fs.writeFileSync('debug_profile.html', html);
    console.log('Saved HTML to debug_profile.html');
  }
}

test().catch(console.error);
