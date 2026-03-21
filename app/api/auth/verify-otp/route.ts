import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

/**
 * [API-V] POST /api/auth/verify-otp
 * Verifies the 6-digit OTP sent to the user.
 */
export async function POST(req: Request) {
  try {
    const { email, otp } = await req.json();

    if (!email || !otp) {
      return NextResponse.json({ error: 'Email and code are required' }, { status: 400 });
    }

    const verificationToken = await prisma.verificationToken.findFirst({
      where: {
        email,
        token: otp,
        action: 'RESET_PASSWORD',
      },
    });

    if (!verificationToken) {
      return NextResponse.json({ error: 'Invalid verification code' }, { status: 400 });
    }

    if (new Date() > verificationToken.expires) {
      return NextResponse.json({ error: 'Verification code has expired' }, { status: 400 });
    }

    return NextResponse.json({ message: 'Code verified successfully' });
  } catch (error) {
    console.error('Verify OTP error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
