import { NextResponse } from 'next/server';
import { pool } from '@/lib/mysqlPool';
import { stringify } from 'csv-stringify/sync';
import ExcelJS from 'exceljs';

const MAX_EXPORT = 10000;
const MAX_KEY_LEN = 64;

function rowsToResponse(rows: any[], format: string) {
  if (format === 'csv') {
    const csv = stringify(rows, { header: true });
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="sulekha_leads.csv"',
      },
    });
  }

  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Leads');
  worksheet.columns = [
    { header: 'Mobile', key: 'mobile' },
    { header: 'Business', key: 'business' },
    { header: 'Pin Code', key: 'pin_code' },
    { header: 'Address', key: 'address' },
    { header: 'Category', key: 'category' },
    { header: 'Source URL', key: 'source_url' },
    { header: 'Scraped At', key: 'scraped_at' },
  ];
  worksheet.addRows(rows);

  return workbook.xlsx.writeBuffer().then(
    (buffer) =>
      new NextResponse(buffer, {
        headers: {
          'Content-Type':
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': 'attachment; filename="sulekha_leads.xlsx"',
        },
      })
  );
}

function sanitizeKeys(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const k = item.trim();
    if (!k || k.length > MAX_KEY_LEN) continue;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(k);
    if (out.length >= MAX_EXPORT) break;
  }
  return out;
}

/**
 * [API-9] GET /api/leads/export — export with optional category/pin filters (legacy).
 * POST /api/leads/export — export only rows matching `keys` (unique_key values).
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const format = searchParams.get('format') || 'csv';
    const category = searchParams.get('category');
    const pin_code = searchParams.get('pin_code');

    let sql =
      'SELECT mobile, business, pin_code, address, category, source_url, scraped_at FROM sulekha_leads';
    const params: unknown[] = [];
    const conditions: string[] = [];

    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }
    if (pin_code) {
      conditions.push('pin_code = ?');
      params.push(pin_code);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY scraped_at DESC LIMIT ' + MAX_EXPORT;

    const [rows]: [any[], unknown] = await pool.query(sql, params);

    if (format === 'csv') {
      return rowsToResponse(rows, format);
    }
    return await rowsToResponse(rows, format);
  } catch (error) {
    console.error('Export API Error:', error);
    return NextResponse.json({ error: 'Export failed' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const format =
      body.format === 'xlsx' || body.format === 'csv' ? body.format : 'csv';
    const exportAll = body.all === true;
    const keys = sanitizeKeys(body.keys);
    const excludeKeys = sanitizeKeys(body.excludeKeys);

    if (exportAll) {
      // Export all leads from DB (optional filters)
      const category =
        typeof body.category === 'string' && body.category.trim()
          ? body.category.trim()
          : null;
      const pin_code =
        typeof body.pin_code === 'string' && body.pin_code.trim()
          ? body.pin_code.trim()
          : null;
      const jobId = body.job_id ? String(body.job_id) : null;

      let sql =
        'SELECT mobile, business, pin_code, address, category, source_url, scraped_at FROM sulekha_leads';
      const params: unknown[] = [];
      const conditions: string[] = [];

      if (category) {
        conditions.push('category = ?');
        params.push(category);
      }
      if (pin_code) {
        conditions.push('pin_code = ?');
        params.push(pin_code);
      }
      if (jobId) {
        conditions.push('job_id = ?');
        params.push(jobId);
      }

      if (conditions.length > 0) {
        sql += ' WHERE ' + conditions.join(' AND ');
      }
      if (excludeKeys.length > 0) {
        const placeholders = excludeKeys.map(() => '?').join(', ');
        const prefix = conditions.length > 0 ? ' AND ' : ' WHERE ';
        sql += `${prefix}unique_key NOT IN (${placeholders})`;
        params.push(...excludeKeys);
      }
      sql += ' ORDER BY scraped_at DESC LIMIT ' + MAX_EXPORT;

      const [rows]: [any[], unknown] = await pool.query(sql, params);

      if (format === 'csv') {
        return rowsToResponse(rows, format);
      }
      return await rowsToResponse(rows, format);
    }

    if (keys.length === 0) {
      return NextResponse.json(
        { error: 'No valid keys provided; select at least one lead.' },
        { status: 400 }
      );
    }

    const placeholders = keys.map(() => '?').join(', ');
    const sql = `SELECT mobile, business, pin_code, address, category, source_url, scraped_at FROM sulekha_leads WHERE unique_key IN (${placeholders}) ORDER BY scraped_at DESC`;

    const [rows]: [any[], unknown] = await pool.query(sql, keys);

    if (format === 'csv') {
      return rowsToResponse(rows, format);
    }
    return await rowsToResponse(rows, format);
  } catch (error) {
    console.error('Export API Error:', error);
    return NextResponse.json({ error: 'Export failed' }, { status: 500 });
  }
}
