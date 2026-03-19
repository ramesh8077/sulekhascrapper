console.log('Script started');
import fs from 'fs';
import { parseSulekhaPage } from '../scraper/parser';
import { validateAndClean } from '../scraper/validator';

async function testAddressFix() {
  console.log('--- TESTING ADDRESS & PINCODE FIX ---');
  
  const html = fs.readFileSync('/tmp/profile_page.html', 'utf8');
  const url = 'https://www.sulekha.com/profile/radhya-enterprises-hoshangabad-bhopal';
  
  const parsed = parseSulekhaPage(html, url);
  console.log('Parsed Result:', JSON.stringify(parsed, null, 2));
  
  if (parsed) {
    const cleaned = validateAndClean(parsed, 0);
    console.log('Cleaned Result:', JSON.stringify(cleaned, null, 2));
    
    if (cleaned?.pin_code === '462011') {
      console.log('✅ Pincode extracted correctly: 462011');
    } else {
      console.error('❌ Pincode extraction FAILED. Expected 462011, got:', cleaned?.pin_code);
    }

    if (cleaned?.address && cleaned.address.includes('AL Qumer Complex')) {
      console.log('✅ Address extracted correctly.');
    } else {
      console.error('❌ Address extraction FAILED.');
    }
  } else {
    console.error('❌ Parsing FAILED.');
  }

  // Test default '0'
  const emptyParsed = { business: 'Test Biz', mobile: '9876543210', address: 'No address here', pin_code: null, category: 'Test', source_url: 'test' };
  const emptyCleaned = validateAndClean(emptyParsed as any, 0);
  if (emptyCleaned?.pin_code === '0') {
    console.log('✅ Default pincode is "0".');
  } else {
    console.error('❌ Default pincode FAILED. Expected "0", got:', emptyCleaned?.pin_code);
  }
}

testAddressFix().then(() => process.exit(0)).catch(err => { console.error(err); process.exit(1); });
