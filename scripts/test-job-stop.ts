import { pool, queryWithRetry } from '../lib/mysqlPool';
import { isJobActive } from '../scraper/utils';

async function testJobStop() {
  console.log('--- TESTING JOB STOP LOGIC ---');

  // 1. Create a dummy job
  const [result]: any = await pool.query(
    'INSERT INTO scraping_jobs (keyword, location_filter, leads_limit, status) VALUES (?, ?, ?, ?)',
    ['stop-test', 'test-city', 100, 'running']
  );
  const jobId = result.insertId;
  console.log(`Created test job ID: ${jobId}`);

  let loopCount = 0;
  let stopped = false;

  // 2. Start a simulation loop
  const simulation = async () => {
    console.log('Starting simulation loop...');
    for (let i = 0; i < 20; i++) {
      const active = await isJobActive(jobId);
      if (!active) {
        console.log(`✅ Simulation detected job ${jobId} is no longer active at step ${i}.`);
        stopped = true;
        break;
      }
      console.log(`Step ${i}: Job ${jobId} is still active...`);
      loopCount++;
      await new Promise(r => setTimeout(r, 1000));
    }
  };

  // 3. Cancel the job after 3 seconds
  setTimeout(async () => {
    console.log(`\n--- Cancelling job ${jobId} from "outside" ---`);
    await pool.query('UPDATE scraping_jobs SET status = "cancelled" WHERE id = ?', [jobId]);
  }, 3500);

  await simulation();

  if (stopped && loopCount < 10) {
    console.log('\n✨ SUCCESS: Job stop logic verified (Cancelled).');
  } else {
    console.log('\n❌ FAILURE: Job did not stop as expected.');
  }

  // 4. Test DELETION
  console.log('\n--- TESTING JOB DELETION LOGIC ---');
  const [result2]: any = await pool.query(
    'INSERT INTO scraping_jobs (keyword, location_filter, leads_limit, status) VALUES (?, ?, ?, ?)',
    ['delete-test', 'test-city', 100, 'running']
  );
  const jobId2 = result2.insertId;
  console.log(`Created test job ID: ${jobId2}`);

  let deletedStopped = false;
  
  setTimeout(async () => {
    console.log(`\n--- Deleting job ${jobId2} from "outside" ---`);
    await pool.query('DELETE FROM scraping_jobs WHERE id = ?', [jobId2]);
  }, 3500);

  for (let i = 0; i < 20; i++) {
    const active = await isJobActive(jobId2);
    if (!active) {
      console.log(`✅ Simulation detected job ${jobId2} is DELETED at step ${i}.`);
      deletedStopped = true;
      break;
    }
    console.log(`Step ${i}: Job ${jobId2} still exists...`);
    await new Promise(r => setTimeout(r, 1000));
  }

  if (deletedStopped) {
    console.log('\n✨ SUCCESS: Job deletion logic verified.');
  } else {
    console.log('\n❌ FAILURE: Job deletion not detected.');
  }

  process.exit(0);
}

testJobStop().catch(err => {
  console.error(err);
  process.exit(1);
});
