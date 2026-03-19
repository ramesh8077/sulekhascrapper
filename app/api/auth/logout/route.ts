import { NextResponse } from 'next/server';
import { redis } from '@/lib/redisClient';

/**
 * [API-2] POST /api/auth/logout
 * Token blacklisting using Redis.
 */
export async function POST(req: Request) {
  const authHeader = req.headers.get('Authorization');
  const token = authHeader?.split(' ')[1] || req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];

  try {
    if (token) {
      // Blacklist token in Redis for 24h as per [API-2]
      await redis.set(`blacklist:${token}`, '1', 'EX', 24 * 60 * 60);
    }
  } catch (error) {
    // Logout should still succeed even if Redis is temporarily unavailable.
    console.warn('Logout blacklist warning:', (error as Error).message);
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set('token', '', {
    path: '/',
    maxAge: 0,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });

  return response;
}
