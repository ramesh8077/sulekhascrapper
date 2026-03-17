import { NextResponse } from 'next/server';
import { suggestBusiness } from '@/lib/esSearch';

/**
 * [API-12] GET /api/leads/suggest
 * Provides business name suggestions from Elasticsearch.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const prefix = searchParams.get('prefix');

    if (!prefix) return NextResponse.json([]);

    const suggestions = await suggestBusiness(prefix);

    return NextResponse.json(suggestions);
  } catch (error) {
    return NextResponse.json([], { status: 200 }); // Fail silently for suggestions
  }
}
