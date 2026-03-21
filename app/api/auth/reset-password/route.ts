import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';

/**
 * [API-R] POST /api/auth/reset-password
 * Verifies the 6-digit OTP and resets the user's password.
 */
export async function POST(req: Request) {
  try {
    const { email, otp, password } = await req.json();

    if (!email || !otp || !password) {
      return NextResponse.json({ error: 'Email, code and new password are required' }, { status: 400 });
    }

    // Find and validate verification code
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

    // Hash new password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update user password
    await prisma.user.update({
      where: { email },
      data: { password: hashedPassword },
    });

    // Delete the token
    await prisma.verificationToken.delete({
      where: { id: verificationToken.id },
    });

    return NextResponse.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: 'Server error during password reset' }, { status: 500 });
  }
}
