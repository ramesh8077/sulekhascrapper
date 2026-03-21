import nodemailer from 'nodemailer';
import { CONFIG } from '../config';

/**
 * [MAILER] Reusable utility to send emails via SMTP.
 */
const transporter = nodemailer.createTransport({
  host: CONFIG.MAIL.host,
  port: CONFIG.MAIL.port,
  secure: CONFIG.MAIL.port === 465, // true for 465, false for other ports
  auth: {
    user: CONFIG.MAIL.user,
    pass: CONFIG.MAIL.pass,
  },
});

export async function sendEmail({ to, subject, text, html }: { to: string; subject: string; text?: string; html?: string }) {
  try {
    const info = await transporter.sendMail({
      from: CONFIG.MAIL.from,
      to,
      subject,
      text,
      html,
    });
    console.log(`[MAILER] Message sent: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error('[MAILER] Send failed:', error);
    throw error;
  }
}
