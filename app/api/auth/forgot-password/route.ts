import { NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';

/**
 * [API-F] POST /api/auth/forgot-password
 * Generate a reset token and store it.
 */
export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      // For security, don't reveal if user exists
      return NextResponse.json({ message: 'If an account exists with this email, a reset link will be sent.' });
    }

    // Generate token
    const token = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 3600000); // 1 hour expiry

    // Save token
    await prisma.verificationToken.create({
      data: {
        email,
        token,
        expires,
        action: 'RESET_PASSWORD',
      },
    });

    // In a real app, send email here. For now, we'll log it and return it for the user.
    console.log(`Password reset token for ${email}: ${token}`);

    return NextResponse.json({
      message: 'If an account exists with this email, a reset link will be sent.',
      debug_token: process.env.NODE_ENV !== 'production' ? token : undefined,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
