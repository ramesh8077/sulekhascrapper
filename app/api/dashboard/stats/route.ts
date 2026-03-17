import { NextResponse } from 'next/server';
import { pool } from '@/lib/mysqlPool';
import { getProgress } from '@/scraper/urlQueue';
import { scrapeQueue } from '@/lib/bullmqQueues';

/**
 * [API-3] GET /api/dashboard/stats
 * Aggregates stats from MySQL, Redis, and BullMQ.
 */
export async function GET() {
  try {
    const today = new Date().toISOString().slice(0, 10);

    // SQL queries for stats
    const [totalLeadsResult]: any = await pool.query('SELECT COUNT(*) as total FROM sulekha_leads');
    const [leadsTodayResult]: any = await pool.query('SELECT COUNT(*) as total FROM sulekha_leads WHERE DATE(scraped_at) = ?', [today]);
    const [jobsTodayResult]: any = await pool.query('SELECT COUNT(*) as total FROM scraping_jobs WHERE DATE(created_at) = ?', [today]);
    const [activeJobsResult]: any = await pool.query('SELECT COUNT(*) as total FROM scraping_jobs WHERE status = "running"');

    // Redis progress stats
    const progress = await getProgress();
    
    // BullMQ queue size
    const queueSize = await scrapeQueue.count();

    const stats = {
      total_leads: totalLeadsResult[0].total,
      jobs_today: jobsTodayResult[0].total,
      leads_today: leadsTodayResult[0].total,
      active_jobs: activeJobsResult[0].total,
      success_rate: progress.total > 0 ? (progress.done / progress.total) * 100 : 0,
      queue_size: queueSize,
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Stats API Error:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
