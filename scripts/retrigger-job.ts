import { discoveryQueue } from '../lib/bullmqQueues';

async function retrigger() {
  const jobId = 12;
  const keyword = 'loans';
  const location_filter = 'chandigarh';
  const limit = 100;
  
  console.log(`Re-triggering discovery for Job ${jobId}...`);
  await discoveryQueue.add('discover', {
    jobId,
    keyword,
    location_filter,
    limit
  }, {
    removeOnComplete: true,
    removeOnFail: false
  });
  
  console.log(`✅ Job ${jobId} discovery re-queued.`);
  setTimeout(() => process.exit(0), 1000);
}

retrigger().catch(console.error);
