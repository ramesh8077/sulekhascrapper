import { testConnection } from '../lib/mysqlPool';

async function main() {
  console.log('Testing MySQL database connection...');
  try {
    await testConnection();
    console.log('✅ MySQL connection successful!');
    process.exit(0);
  } catch (error) {
    console.error('❌ MySQL connection failed:');
    console.error(error);
    process.exit(1);
  }
}

main();
