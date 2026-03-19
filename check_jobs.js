const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config();

async function check() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  const [rows] = await pool.query('SELECT id, keyword, status, processed_urls, total_urls_estimate, leads_collected FROM scraping_jobs ORDER BY id DESC LIMIT 5');
  console.log('--- RECENT JOBS ---');
  console.table(rows);
  await pool.end();
}

check().catch(console.error);
