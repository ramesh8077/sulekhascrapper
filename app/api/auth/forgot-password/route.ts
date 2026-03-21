import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { sendEmail } from '@/lib/mailer';
import { TokenAction } from '@prisma/client';

/**
 * [API-F] POST /api/auth/forgot-password
 * Generate a 6-digit reset OTP and send it via email.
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
      return NextResponse.json({ message: 'If an account exists with this email, a verification code will be sent.' });
    }

    // Generate 6-digit OTP code
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(Date.now() + 600000); // 10 mins expiry
    const now = new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' });

    console.log(`[AUTH-DEBUG] [${now}] Generating OTP for ${email}: ${otp}`);

    // Save/Update token (Using findFirst/update/create to avoid upsert naming issues with composite keys)
    const existingToken = await prisma.verificationToken.findFirst({
      where: {
        email,
        action: TokenAction.RESET_PASSWORD
      }
    });

    if (existingToken) {
      await prisma.verificationToken.update({
        where: { id: existingToken.id },
        data: { token: otp, expires }
      });
    } else {
      await prisma.verificationToken.create({
        data: {
          email,
          token: otp,
          expires,
          action: TokenAction.RESET_PASSWORD
        }
      });
    }

    // Send Email
    try {
      await sendEmail({
        to: email,
        subject: 'Password Reset Verification Code',
        html: `
          <div style="font-family: sans-serif; padding: 20px; color: #333; max-width: 500px; margin: auto; border: 1px solid #e5e7eb; border-radius: 12px;">
            <h2 style="color: #4f46e5; text-align: center;">Shield Password Reset</h2>
            <p>Hello,</p>
            <p>You requested to reset your password. Use the following 6-digit verification code to proceed:</p>
            <div style="background: #f3f4f6; padding: 20px; border-radius: 12px; font-size: 32px; font-weight: 800; text-align: center; letter-spacing: 12px; color: #1f2937; margin: 20px 0;">
              ${otp}
            </div>
            <p style="font-size: 14px; color: #6b7280; text-align: center;">Generated at: ${now} (IST)</p>
            <p style="font-size: 14px; color: #6b7280; text-align: center;">This code will expire in 10 minutes.</p>
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
            <p style="font-size: 12px; color: #9ca3af; text-align: center;">If you didn't request this, you can safely ignore this email.</p>
          </div>
        `,
      });
    } catch (mailError: any) {
      console.error('Failed to send email:', mailError.message);
      // Fallback: log it so it can still be used for testing if SMTP fails
      console.log(`[AUTH-DEBUG] OTP for ${email}: ${otp}`);
    }

    return NextResponse.json({
      message: 'Verification code sent to your email.',
      debug_otp: process.env.NODE_ENV !== 'production' ? otp : undefined,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}
