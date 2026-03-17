import { NextResponse } from 'next/server';
import { getAnalytics } from '@/lib/esSearch';

/**
 * [API-10] GET /api/analytics/charts
 * Returns aggregated analytics data for Recharts.
 */
export async function GET() {
  try {
    const data = await getAnalytics();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Charts API Error:', error);
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
