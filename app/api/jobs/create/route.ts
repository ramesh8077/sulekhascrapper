import { NextResponse } from 'next/server';
import { pool } from '@/lib/mysqlPool';
import { scrapeQueue } from '@/lib/bullmqQueues';

/**
 * [API-4] POST /api/jobs/create
 * Creates a new scraping job.
 */
export async function POST(req: Request) {
  try {
    const { keyword, location_filter, total_urls_estimate } = await req.json();

    if (!keyword || !location_filter) {
      return NextResponse.json({ error: 'Category and City are required' }, { status: 400 });
    }

    const [result]: any = await pool.query(
      'INSERT INTO scraping_jobs (keyword, location_filter, total_urls_estimate, status) VALUES (?, ?, ?, ?)',
      [keyword, location_filter, total_urls_estimate || 1000, 'pending']
    );

    const jobId = result.insertId;

    // Optional: Auto-queue job via BullMQ
    // await scrapeQueue.add('scrape', { jobId, keyword, location_filter, limit: total_urls_estimate });

    console.log(`[JOB-CREATE] Created job ${jobId} for ${keyword} in ${location_filter} (Size: ${total_urls_estimate})`);

    return NextResponse.json({
      job_id: jobId,
      status: 'pending',
      message: 'Job record created successfully. System is preparing for extraction.'
    });
  } catch (error) {
    console.error('Create Job API Error:', error);
    return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
  }
}
