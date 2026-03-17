import prisma from '../lib/prisma';

async function main() {
  console.log('Testing Prisma database connection...');
  try {
    // Try to count leads (should be 0 but connection should work)
    const leadCount = await prisma.sulekhaLead.count();
    console.log(`✅ Prisma connection successful! Found ${leadCount} leads.`);
    
    // Try to count jobs
    const jobCount = await prisma.scrapingJob.count();
    console.log(`✅ Prisma connection successful! Found ${jobCount} jobs.`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Prisma connection failed:');
    console.error(error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
