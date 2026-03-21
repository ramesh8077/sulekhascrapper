import { NextResponse } from 'next/server';
import { pool } from '@/lib/mysqlPool';

/**
 * [API] GET /api/jobs/[id]/leads
 * Lists leads collected for a specific job with pagination.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: jobId } = await params;
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const size = parseInt(searchParams.get('size') || '20');
    const offset = (page - 1) * size;

    // Fetch leads for the specific jobId
    const [leads]: [any[], any] = await pool.query(
      `SELECT * FROM sulekha_leads 
       WHERE job_id = ? 
       ORDER BY scraped_at DESC 
       LIMIT ? OFFSET ?`,
      [jobId, size, offset]
    );

    // Fetch total count for pagination
    const [totalResult]: any = await pool.query(
      'SELECT COUNT(*) as total FROM sulekha_leads WHERE job_id = ?',
      [jobId]
    );

    return NextResponse.json({
      leads,
      total: totalResult[0].total,
      page,
      size,
    });
  } catch (error) {
    console.error('Error fetching leads for job:', error);
    return NextResponse.json({ error: 'Failed to fetch leads for this job' }, { status: 500 });
  }
}
