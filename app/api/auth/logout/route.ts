import { NextResponse } from 'next/server';
import { redis } from '@/lib/redisClient';

/**
 * [API-2] POST /api/auth/logout
 * Token blacklisting using Redis.
 */
export async function POST(req: Request) {
  const authHeader = req.headers.get('Authorization');
  const token = authHeader?.split(' ')[1] || req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];

  if (token) {
    // Blacklist token in Redis for 24h as per [API-2]
    await redis.set(`blacklist:${token}`, '1', 'EX', 24 * 60 * 60);
  }

  const response = NextResponse.json({ success: true });
  response.cookies.delete('token');
  
  return response;
}
