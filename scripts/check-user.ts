import 'dotenv/config';
import prisma from '../lib/prisma';

async function main() {
  try {
    const count = await prisma.user.count();
    console.log(`User count: ${count}`);
    const users = await prisma.user.findMany({ take: 5 });
    console.log('Users:', users.map(u => ({ id: u.id, email: u.email })));
  } catch (error) {
    console.error('Database connection or query failed:');
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
