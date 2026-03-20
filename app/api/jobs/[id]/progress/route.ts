import { NextResponse } from 'next/server';
import { pool } from '@/lib/mysqlPool';

/**
 * [API-6] GET /api/jobs/[id]/progress
 * Returns real-time progress of a scraping job.
 * Reads from Redis progress HASH.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const jobId = parseInt(id);

    const [jobRows]: [any[], any] = await pool.query(
      `SELECT id, status, processed_urls, total_urls_estimate
       FROM scraping_jobs
       WHERE id = ?`,
      [jobId]
    );

    if (jobRows.length === 0) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const job = jobRows[0];
    const processed_urls = Number(job.processed_urls || 0);
    const total_urls = Number(job.total_urls_estimate || 0);

    // Fetch leads collected for this specific job from MySQL
    const [leadsResult]: any = await pool.query(
      'SELECT COUNT(*) as count FROM sulekha_leads WHERE job_id = ?',
      [jobId]
    );

    const leads_collected = leadsResult[0].count;
    const percent_complete =
      total_urls > 0
        ? Math.min((processed_urls / total_urls) * 100, 100)
        : job.status === 'completed'
          ? 100
          : 0;
    
    // Simple ETA calculation: 5 seconds per URL remaining
    const remaining = Math.max(total_urls - processed_urls, 0);
    const eta_minutes = job.status === 'completed' ? 0 : Math.ceil((remaining * 5) / 60);

    return NextResponse.json({
      job_id: jobId,
      status: job.status,
      processed_urls,
      total_urls,
      leads_collected,
      percent_complete,
      eta_minutes,
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch progress' }, { status: 500 });
  }
}
