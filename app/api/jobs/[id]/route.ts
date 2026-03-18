import { NextResponse } from 'next/server';
import { pool } from '@/lib/mysqlPool';

/**
 * [API-7] DELETE /api/jobs/[id]
 * Permanently deletes the job row only. Generated leads are kept.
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

/**
 * [API] PATCH /api/jobs/[id]
 * Update job (e.g. set status to cancelled for "Kill Process").
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: jobId } = await params;
    const body = await req.json().catch(() => ({}));
    const { status } = body as { status?: string };

    const [rows]: [any[], any] = await pool.query('SELECT id FROM scraping_jobs WHERE id = ?', [jobId]);
    if (rows.length === 0) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    if (status === 'cancelled') {
      await pool.query('UPDATE scraping_jobs SET status = ? WHERE id = ?', ['cancelled', jobId]);
      return NextResponse.json({ success: true, message: 'Job cancelled' });
    }

    return NextResponse.json({ error: 'Invalid update' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update job' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: jobId } = await params;

    const [rows]: [any[], any] = await pool.query('SELECT id FROM scraping_jobs WHERE id = ?', [jobId]);
    if (rows.length === 0) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    await pool.query('DELETE FROM scraping_jobs WHERE id = ?', [jobId]);

    return NextResponse.json({ success: true, message: 'Job deleted' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete job' }, { status: 500 });
  }
}
