import { NextResponse } from 'next/server';
import { getProgress } from '@/scraper/urlQueue';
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
    const progress = await getProgress();

    // Fetch leads collected for this specific job from MySQL
    const [leadsResult]: any = await pool.query(
      'SELECT COUNT(*) as count FROM sulekha_leads WHERE job_id = ?',
      [jobId]
    );

    const leads_collected = leadsResult[0].count;
    const percent_complete = progress.total > 0 ? (progress.done / progress.total) * 100 : 0;
    
    // Simple ETA calculation: 5 seconds per URL remaining
    const remaining = progress.total - progress.done;
    const eta_minutes = Math.ceil((remaining * 5) / 60);

    return NextResponse.json({
      job_id: jobId,
      status: progress.done >= progress.total ? 'completed' : 'running',
      processed_urls: progress.done,
      total_urls: progress.total,
      leads_collected,
      percent_complete,
      eta_minutes,
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch progress' }, { status: 500 });
  }
}
