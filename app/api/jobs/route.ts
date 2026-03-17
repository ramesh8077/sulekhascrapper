import { NextResponse } from 'next/server';
import { pool } from '@/lib/mysqlPool';

/**
 * [API-5] GET /api/jobs
 * Lists scraping jobs with pagination.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const size = parseInt(searchParams.get('size') || '10');
    const offset = (page - 1) * size;

    const [rows]: [any[], any] = await pool.query(
      'SELECT * FROM scraping_jobs ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [size, offset]
    );

    const [totalResult]: any = await pool.query('SELECT COUNT(*) as total FROM scraping_jobs');

    return NextResponse.json({
      jobs: rows,
      total: totalResult[0].total,
      page,
      size,
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
  }
}
