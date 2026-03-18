import { NextResponse } from 'next/server';
import { pool } from '@/lib/mysqlPool';

/**
 * [API-7] DELETE /api/jobs/[id]
 * Marks a job as cancelled.
 * [API-5] GET /api/jobs/[id]
 * Gets single job detail.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: jobId } = await params;
    const [rows]: [any[], any] = await pool.query('SELECT * FROM scraping_jobs WHERE id = ?', [jobId]);
    
    if (rows.length === 0) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }
    
    return NextResponse.json(rows[0]);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch job' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: jobId } = await params;
    await pool.query('UPDATE scraping_jobs SET status = "cancelled" WHERE id = ?', [jobId]);
    
    return NextResponse.json({ success: true, message: 'Job cancelled' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to cancel job' }, { status: 500 });
  }
}
