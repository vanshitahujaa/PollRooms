const { pool } = require('./connection');

async function initTables() {
    await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

    await pool.query(`
    CREATE TABLE IF NOT EXISTS polls (
      id TEXT PRIMARY KEY,
      question TEXT NOT NULL,
      options JSONB NOT NULL,
      visibility TEXT DEFAULT 'public',
      status TEXT DEFAULT 'active',
      ends_at TIMESTAMPTZ,
      created_by INTEGER REFERENCES users(id),
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

    await pool.query(`
    CREATE TABLE IF NOT EXISTS votes (
      id SERIAL PRIMARY KEY,
      poll_id TEXT REFERENCES polls(id),
      option_id INTEGER NOT NULL,
      user_id INTEGER REFERENCES users(id),
      voter_id TEXT,
      ip_addr TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

    console.log('Database tables initialized');
}

module.exports = { initTables };
