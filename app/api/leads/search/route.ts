import { NextResponse } from 'next/server';
import { searchLeads } from '@/lib/esSearch';

/**
 * [API-8] GET /api/leads/search
 * Search leads using Elasticsearch.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get('q') || undefined;
    const category = searchParams.get('category') || undefined;
    const pin_code = searchParams.get('pin_code') || undefined;
    const city = searchParams.get('city') || undefined;
    const page = parseInt(searchParams.get('page') || '1');
    const size = parseInt(searchParams.get('size') || '20');

    const result = await searchLeads(q, category, pin_code, city, page, size);

    return NextResponse.json({
      ...result,
      page,
      size,
    });
  } catch (error) {
    console.error('Search API Error:', error);
    return NextResponse.json({ error: 'Search failed' }, { status: 500 });
  }
}
