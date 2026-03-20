import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { CONFIG } from '@/config';
import prisma from '@/lib/prisma';

/**
 * Helper to get user ID from request cookies.
 */
async function getUserId(req: Request) {
  const token = req.headers.get('cookie')
    ?.split('; ')
    .find(c => c.startsWith('token='))
    ?.split('=')[1];

  if (!token) return null;

  try {
    const secret = new TextEncoder().encode(CONFIG.AUTH.jwtSecret);
    const { payload } = await jwtVerify(token, secret);
    return payload.id as string;
  } catch {
    return null;
  }
}

/**
 * [API-P] GET /api/user/profile
 * Get current user profile.
 */
export async function GET(req: Request) {
  try {
    const userId = await getUserId(req);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ user });
  } catch (error) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

/**
 * [API-P] PATCH /api/user/profile
 * Update current user profile (name, email, password).
 */
export async function PATCH(req: Request) {
  try {
    const userId = await getUserId(req);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, email, password, currentPassword, newPassword } = await req.json();
    const requestedNewPassword = newPassword || password;
    const updateData: any = {};

    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (requestedNewPassword) {
      if (!currentPassword) {
        return NextResponse.json({ error: 'Current password is required' }, { status: 400 });
      }

      const existingUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { password: true },
      });

      if (!existingUser) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }

      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, existingUser.password);
      if (!isCurrentPasswordValid) {
        return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 });
      }

      updateData.password = await bcrypt.hash(requestedNewPassword, 10);
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No data provided to update' }, { status: 400 });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: { id: true, name: true, email: true, role: true, updatedAt: true },
    });

    return NextResponse.json({
      message: 'Profile updated successfully',
      user: updatedUser,
    });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: 'Server error during profile update' }, { status: 500 });
  }
}

/**
 * [API-P] DELETE /api/user/profile
 * Delete current user account.
 */
export async function DELETE(req: Request) {
  try {
    const userId = await getUserId(req);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await prisma.user.delete({
      where: { id: userId },
    });

    const response = NextResponse.json({ message: 'Account deleted successfully' });
    response.cookies.set('token', '', {
      path: '/',
      maxAge: 0,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });

    return response;
  } catch (error) {
    console.error('Profile delete error:', error);
    return NextResponse.json({ error: 'Server error during account deletion' }, { status: 500 });
  }
}
