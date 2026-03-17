import { NextResponse } from 'next/server';
import { pool } from '@/lib/mysqlPool';

/**
 * [API-11] GET /api/analytics/summary
 * Returns high-level analytics summary.
 */
export async function GET() {
  try {
    const [totalLeads]: any = await pool.query('SELECT COUNT(*) as count FROM sulekha_leads');
    const [totalJobs]: any = await pool.query('SELECT COUNT(*) as count FROM scraping_jobs');
    const [topCategory]: any = await pool.query(
      'SELECT category, COUNT(*) as count FROM sulekha_leads GROUP BY category ORDER BY count DESC LIMIT 1'
    );
    const [topPin]: any = await pool.query(
      'SELECT pin_code, COUNT(*) as count FROM sulekha_leads GROUP BY pin_code ORDER BY count DESC LIMIT 1'
    );

    return NextResponse.json({
      total_leads: totalLeads[0].count,
      total_jobs: totalJobs[0].count,
      avg_leads_per_job: totalJobs[0].count > 0 ? totalLeads[0].count / totalJobs[0].count : 0,
      top_category: topCategory[0]?.category || 'N/A',
      top_pin_code: topPin[0]?.pin_code || 'N/A',
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
