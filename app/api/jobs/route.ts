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
    const status = searchParams.get('status');
    const offset = (page - 1) * size;
    const validStatuses = ['pending', 'running', 'completed'];
    const hasStatusFilter = !!status && validStatuses.includes(status);

    const whereClause = hasStatusFilter ? 'WHERE j.status = ?' : '';
    const listParams = hasStatusFilter ? [status, size, offset] : [size, offset];
    const countParams = hasStatusFilter ? [status] : [];

    const [rows]: [any[], any] = await pool.query(
      `SELECT
        j.*,
        COALESCE(l.leads_count, 0) AS leads_collected
      FROM scraping_jobs j
      LEFT JOIN (
        SELECT job_id, COUNT(*) AS leads_count
        FROM sulekha_leads
        GROUP BY job_id
      ) l ON l.job_id = j.id
      ${whereClause}
      ORDER BY j.created_at DESC
      LIMIT ? OFFSET ?`,
      listParams
    );

    const [totalResult]: any = await pool.query(
      `SELECT COUNT(*) as total FROM scraping_jobs j ${whereClause}`,
      countParams
    );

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
