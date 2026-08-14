const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host:               process.env.DB_HOST || 'localhost',
  port:               process.env.DB_PORT || 3306,
  user:               process.env.DB_USER || 'root',
  password:           process.env.DB_PASSWORD || '',
  database:           process.env.DB_NAME  || 'fashionstore',
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
  timezone:           '+07:00',
  charset:            'utf8mb4',
});

// Test connection on startup
pool.getConnection()
  .then(conn => {
    console.log('✅ MySQL connected successfully');
    conn.release();
  })
  .catch(err => {
    console.error('❌ MySQL connection error:', err.code || err.message || err);
    if (err.code === 'ECONNREFUSED') {
      console.error('👉 Lỗi: Chưa bật dịch vụ MySQL Server (hoặc sai DB_PORT 3306). Hãy bật XAMPP / MySQL Service.');
    } else if (err.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('👉 Lỗi: Sai DB_USER hoặc DB_PASSWORD trong file backend/.env');
    } else if (err.code === 'ER_BAD_DB_ERROR') {
      console.error('👉 Lỗi: Chưa tạo database "fashionstore". Hãy chạy script trong database/schema.sql vào MySQL.');
    }
    process.exit(1);
  });

module.exports = pool;
