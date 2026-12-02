require('dotenv').config();
const { pool, initDB } = require('./models/db');
const bcrypt = require('bcryptjs');

async function seed() {
  await initDB();

  // Create default admin user if none exists
  const { rows } = await pool.query('SELECT COUNT(*) FROM users');
  if (parseInt(rows[0].count) === 0) {
    const hash = await bcrypt.hash('admin123', 10);
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)`,
      ['Jyothish', 'jyothish@fabtech.ae', hash, 'admin']
    );

    const users = [
      ['Jeffrey',  'jeffrey@fabtech.ae',  'customs_officer'],
      ['Glorian',  'glorian@fabtech.ae',  'logistics_officer'],
      ['Stephan',  'stephan@fabtech.ae',  'finance'],
    ];
    for (const [name, email, role] of users) {
      const h = await bcrypt.hash('pass123', 10);
      await pool.query(
        `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
        [name, email, h, role]
      );
    }
    console.log('✓ Fabtech users created');
    console.log('  Admin:    jyothish@fabtech.ae  / admin123');
    console.log('  Jeffrey:  jeffrey@fabtech.ae   / pass123  (Customs Officer)');
    console.log('  Glorian:  glorian@fabtech.ae   / pass123  (Logistics Officer)');
    console.log('  Stephan:  stephan@fabtech.ae   / pass123  (Finance)');
  }

  console.log('✓ Database ready');
  process.exit(0);
}

seed().catch(err => { console.error('Seed error:', err); process.exit(1); });
