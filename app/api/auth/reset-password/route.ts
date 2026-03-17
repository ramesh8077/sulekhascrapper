import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';

/**
 * [API-R] POST /api/auth/reset-password
 * Reset password using a valid token.
 */
export async function POST(req: Request) {
  try {
    const { token, password } = await req.json();

    if (!token || !password) {
      return NextResponse.json({ error: 'Token and new password are required' }, { status: 400 });
    }

    // Find and validate token
    const verificationToken = await prisma.verificationToken.findUnique({
      where: { token },
    });

    if (!verificationToken || verificationToken.expires < new Date() || verificationToken.action !== 'RESET_PASSWORD') {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 400 });
    }

    // Update user password
    const hashedPassword = await bcrypt.hash(password, 10);
    await prisma.user.update({
      where: { email: verificationToken.email },
      data: { password: hashedPassword },
    });

    // Delete the token
    await prisma.verificationToken.delete({
      where: { token },
    });

    return NextResponse.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: 'Server error during password reset' }, { status: 500 });
  }
}
