const mysql = require('mysql2/promise');
require('dotenv').config();

async function check() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  const [rows] = await pool.query('SELECT id, business, pin_code, category, job_id FROM sulekha_leads ORDER BY id DESC LIMIT 15');
  console.log('--- RECENT LEADS ---');
  console.table(rows);
  await pool.end();
}

check().catch(console.error);
