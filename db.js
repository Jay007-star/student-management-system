require('dotenv').config()
const mysql = require('mysql2/promise')
const host = process.env.DB_HOST || 'localhost'

module.exports = mysql.createPool({
  host,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'student_db',
  waitForConnections: true,
  connectionLimit: Number.parseInt(process.env.DB_CONNECTION_LIMIT || '10', 10),
  queueLimit: 0,
  charset: 'utf8mb4',
  // MySQL 8 uses RSA key exchange when a password is sent without TLS.
  // Permit key retrieval only for loopback connections.
  allowPublicKeyRetrieval: ['localhost', '127.0.0.1', '::1'].includes(host.toLowerCase())
    || process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
})
