import nodemailer from 'nodemailer';
import { CONFIG } from '../config';

async function testEmail() {
  console.log('--- Testing SMTP Connection ---');
  console.log('Host:', CONFIG.MAIL.host);
  console.log('Port:', CONFIG.MAIL.port);
  console.log('User:', `"${CONFIG.MAIL.user}"`, '(Length:', CONFIG.MAIL.user.length, ')');
  console.log('Pass:', `"${CONFIG.MAIL.pass}"`, '(Length:', CONFIG.MAIL.pass.length, ')');
  console.log('From:', CONFIG.MAIL.from);

  const transporter = nodemailer.createTransport({
    host: CONFIG.MAIL.host,
    port: CONFIG.MAIL.port,
    secure: CONFIG.MAIL.port === 465,
    auth: {
      user: CONFIG.MAIL.user,
      pass: CONFIG.MAIL.pass,
    },
  });

  try {
    // Verify connection configuration
    await transporter.verify();
    console.log('✅ Connection has been established successfully (Port 587)');

    // Send a test email
    const info = await transporter.sendMail({
      from: CONFIG.MAIL.from,
      to: CONFIG.MAIL.user, // Send to self
      subject: 'SMTP Verification Test',
      text: 'If you are reading this, your SMTP configuration is working!',
      html: '<b>If you are reading this, your SMTP configuration is working!</b>',
    });

    console.log('✅ Test email sent: %s', info.messageId);
  } catch (error: any) {
    console.warn('❌ Port 587 Error:', error.message);
    
    console.log('\n--- Retrying with Port 465 ---');
    const secureTransporter = nodemailer.createTransport({
      host: CONFIG.MAIL.host,
      port: 465,
      secure: true,
      auth: {
        user: CONFIG.MAIL.user,
        pass: CONFIG.MAIL.pass,
      },
    });

    try {
      await secureTransporter.verify();
      console.log('✅ Connection has been established successfully (Port 465)');
    } catch (error465: any) {
      console.error('❌ Port 465 Error:', error465.message);
      console.log('\n--- Troubleshooting Tips ---');
      console.log('1. Ensure you used the Correct Email account for the App Password: rc461049@gmail.com');
      console.log('2. Ensure "2-Step Verification" is ON for this account.');
      console.log('3. Sometimes Google blocks a sign-in; check your email for a security alert.');
    }
  }
}

testEmail();
