import { NextResponse } from 'next/server';
import { pool } from '@/lib/mysqlPool';
import { stringify } from 'csv-stringify/sync';
import ExcelJS from 'exceljs';

/**
 * [API-9] GET /api/leads/export
 * Exports leads to CSV or XLSX format.
 * Fetches from MySQL for accurate data.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const format = searchParams.get('format') || 'csv';
    const category = searchParams.get('category');
    const pin_code = searchParams.get('pin_code');

    let sql = 'SELECT mobile, business, pin_code, address, category, source_url, scraped_at FROM sulekha_leads';
    const params: any[] = [];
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

    sql += ' ORDER BY scraped_at DESC LIMIT 10000';

    const [rows]: [any[], any] = await pool.query(sql, params);

    if (format === 'csv') {
      const csv = stringify(rows, { header: true });
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': 'attachment; filename="sulekha_leads.csv"',
        },
      });
    } else {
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
      
      const buffer = await workbook.xlsx.writeBuffer();
      return new NextResponse(buffer, {
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': 'attachment; filename="sulekha_leads.xlsx"',
        },
      });
    }
  } catch (error) {
    console.error('Export API Error:', error);
    return NextResponse.json({ error: 'Export failed' }, { status: 500 });
  }
}
