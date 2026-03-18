import { NextResponse } from 'next/server';
import { pool } from '@/lib/mysqlPool';
import { discoveryQueue } from '@/lib/bullmqQueues';

export async function POST(req: Request) {
  try {
    const { keyword, location_filter, leads_limit } = await req.json();

    if (!keyword || !location_filter) {
      return NextResponse.json({ error: 'Category and City are required' }, { status: 400 });
    }

    const leadsTarget = leads_limit || 100;

    const [result]: any = await pool.query(
      'INSERT INTO scraping_jobs (keyword, location_filter, total_urls_estimate, leads_limit, status) VALUES (?, ?, ?, ?, ?)',
      [keyword, location_filter, 0, leadsTarget, 'pending']
    );

    const jobId = result.insertId;

    // Trigger URL Discovery via BullMQ
    await discoveryQueue.add('discover', { 
      jobId, 
      keyword, 
      location_filter, 
      leads_limit: leadsTarget 
    }, {
      removeOnComplete: true,
      removeOnFail: false
    });

    console.log(`[JOB-CREATE] Created job ${jobId} for ${keyword} in ${location_filter} (Leads Limit: ${leadsTarget})`);

    return NextResponse.json({
      job_id: jobId,
      status: 'pending',
      message: 'Job created. Discovering listings...'
    });
  } catch (error) {
    console.error('Create Job API Error:', error);
    return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
  }
}