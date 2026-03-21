import { NextResponse } from 'next/server';
import { pool, queryWithRetry } from '@/lib/mysqlPool';
import { getProgress } from '@/scraper/urlQueue';
import { scrapeQueue } from '@/lib/bullmqQueues';
import { getQuickStats } from '@/lib/esSearch';

/**
 * [API-3] GET /api/dashboard/stats
 * Aggregates stats from MySQL, Redis, BullMQ, and Elasticsearch.
 */
export async function GET() {
  try {
    const today = new Date().toISOString().slice(0, 10);

    // Run all fetches in parallel for maximum performance
    const [
      [jobsTodayResult],
      [activeJobsResult],
      [completedJobsResult],
      [failedJobsResult],
      esStats,
      progress,
      queueSize
    ]: any = await Promise.all([
      queryWithRetry('SELECT COUNT(*) as total FROM scraping_jobs WHERE created_at >= ?', [today + ' 00:00:00']),
      queryWithRetry('SELECT COUNT(*) as total FROM scraping_jobs WHERE status = "running"'),
      queryWithRetry('SELECT COUNT(*) as total FROM scraping_jobs WHERE status = "completed"'),
      queryWithRetry('SELECT COUNT(*) as total FROM scraping_jobs WHERE status = "failed"'),
      getQuickStats(),
      getProgress(),
      scrapeQueue.count()
    ]);

    const stats = {
      total_leads: esStats.total_leads,
      jobs_today: jobsTodayResult[0].total,
      leads_today: esStats.leads_today,
      active_jobs: activeJobsResult[0].total,
      completed_jobs: completedJobsResult[0].total,
      failed_jobs: failedJobsResult[0].total,
      success_rate: progress.total > 0 ? (progress.done / progress.total) * 100 : 0,
      queue_size: queueSize,
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Stats API Error:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
