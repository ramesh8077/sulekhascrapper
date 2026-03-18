import { NextResponse } from 'next/server';
import { pool } from '@/lib/mysqlPool';
import { getQuickStats } from '@/lib/esSearch';

/**
 * [API-11] GET /api/analytics/summary
 * Returns high-level analytics summary using Elasticsearch for scale.
 */
export async function GET() {
  try {
    // MySQL for small table (jobs)
    const [totalJobs]: any = await pool.query('SELECT COUNT(*) as count FROM scraping_jobs');
    
    // Fast ES aggregations for large table (leads)
    const esStats = await getQuickStats();

    return NextResponse.json({
      total_leads: esStats.total_leads,
      total_jobs: totalJobs[0].count,
      avg_leads_per_job: totalJobs[0].count > 0 ? esStats.total_leads / totalJobs[0].count : 0,
      top_category: esStats.top_category,
      top_pin_code: esStats.top_pin_code,
    });
  } catch (error) {
    console.error('Analytics Summary Error:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
