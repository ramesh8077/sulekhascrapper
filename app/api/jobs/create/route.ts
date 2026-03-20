import { NextResponse } from 'next/server';
import { pool, queryWithRetry } from '@/lib/mysqlPool';

export async function POST(req: Request) {
  try {
    const { campaign_name, keyword, location_filter, leads_limit } = await req.json();

    if (!keyword || !location_filter) {
      return NextResponse.json({ error: 'Category and City are required' }, { status: 400 });
    }

    const leadsTarget = leads_limit || 100;
    
    // Insert job as 'pending' — the worker's Job Controller will pick it up sequentially
    const [result]: any = await queryWithRetry(
      'INSERT INTO scraping_jobs (campaign_name, keyword, location_filter, total_urls_estimate, leads_limit, status) VALUES (?, ?, ?, ?, ?, ?)',
      [campaign_name || null, keyword, location_filter, 0, leadsTarget, 'pending']
    );

    const jobId = result.insertId;

    // Check how many jobs are ahead in the queue
    const [pendingCount]: any = await queryWithRetry(
      'SELECT COUNT(*) as count FROM scraping_jobs WHERE status IN ("pending", "running") AND id < ?',
      [jobId]
    );
    const queuePosition = (pendingCount[0]?.count || 0) + 1;

    console.log(`[JOB-CREATE] Created job ${jobId} for "${keyword}" in "${location_filter}" (Leads: ${leadsTarget}, Queue Position: ${queuePosition})`);

    return NextResponse.json({
      job_id: jobId,
      status: 'pending',
      queue_position: queuePosition,
      message: queuePosition === 1 
        ? 'Job created. Will start processing shortly.' 
        : `Job created. ${queuePosition - 1} job(s) ahead in queue.`
    });
  } catch (error) {
    console.error('Create Job API Error:', error);
    return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
  }
}