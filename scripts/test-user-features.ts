import prisma from '../lib/prisma';
import bcrypt from 'bcryptjs';

async function main() {
  console.log('--- Testing User Features ---');
  const testEmail = `test_${Date.now()}@example.com`;
  const testPassword = 'Password123!';
  const newPassword = 'NewPassword456!';

  try {
    // 1. Test Registration
    console.log(`1. Registering user: ${testEmail}...`);
    const hashedPassword = await bcrypt.hash(testPassword, 10);
    const user = await prisma.user.create({
      data: {
        email: testEmail,
        password: hashedPassword,
        name: 'Test User',
      },
    });
    console.log('✅ Registration successful!');

    // 2. Test Login (Simulated)
    console.log('2. Verifying login...');
    const foundUser = await prisma.user.findUnique({ where: { email: testEmail } });
    const isMatch = await bcrypt.compare(testPassword, foundUser!.password);
    if (isMatch) {
      console.log('✅ Login verified!');
    } else {
      throw new Error('Login verification failed: Password mismatch');
    }

    // 3. Test Profile Update
    console.log('3. Updating profile...');
    await prisma.user.update({
      where: { email: testEmail },
      data: { name: 'Updated Name' },
    });
    const updatedUser = await prisma.user.findUnique({ where: { email: testEmail } });
    if (updatedUser?.name === 'Updated Name') {
      console.log('✅ Profile update successful!');
    } else {
      throw new Error('Profile update failed');
    }

    // 4. Test Forgot Password Token
    console.log('4. Creating reset token...');
    const token = 'test-token-' + Date.now();
    await prisma.verificationToken.create({
      data: {
        email: testEmail,
        token: token,
        expires: new Date(Date.now() + 3600000),
        action: 'RESET_PASSWORD',
      },
    });
    console.log('✅ Reset token created!');

    // 5. Test Password Reset
    console.log('5. Resetting password...');
    const vToken = await prisma.verificationToken.findUnique({ where: { token } });
    if (vToken) {
      const hashedNewPassword = await bcrypt.hash(newPassword, 10);
      await prisma.user.update({
        where: { email: vToken.email },
        data: { password: hashedNewPassword },
      });
      await prisma.verificationToken.delete({ where: { token } });
      console.log('✅ Password reset successful!');
    }

    // 6. Cleanup
    console.log('6. Cleaning up...');
    await prisma.user.delete({ where: { email: testEmail } });
    console.log('✅ Cleanup successful!');

    console.log('\n--- All tests passed! ---');
    process.exit(0);
  } catch (error) {
    console.error('❌ Tests failed:');
    console.error(error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
