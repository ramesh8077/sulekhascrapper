import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';
import { CONFIG } from '../config';
import { redis } from '../lib/redisClient';

/**
 * [API-13] JWT Middleware to protect routes.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Paths to exclude from authentication
  if (
    pathname.startsWith('/api/auth/login') ||
    pathname.startsWith('/api/auth/register') ||
    pathname.startsWith('/api/auth/forgot-password') ||
    pathname.startsWith('/api/auth/reset-password') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/_next') ||
    pathname === '/'
  ) {
    return NextResponse.next();
  }

  const token = 
    request.cookies.get('token')?.value || 
    request.headers.get('Authorization')?.split(' ')[1];

  if (!token) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  try {
    // Check Redis blacklist [API-13]
    const isBlacklisted = await redis.get(`blacklist:${token}`);
    if (isBlacklisted) throw new Error('Token blacklisted');

    // Verify JWT
    const secret = new TextEncoder().encode(CONFIG.AUTH.jwtSecret);
    await jwtVerify(token, secret);
    
    return NextResponse.next();
  } catch (error) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
