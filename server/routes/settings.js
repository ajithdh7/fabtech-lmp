const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { pool } = require('../models/db');
const { auth, requireRole } = require('../middleware/auth');

// Tax codes
router.get('/tax-codes', auth, async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM tax_codes ORDER BY code');
  res.json(rows);
});
router.post('/tax-codes', auth, requireRole('admin'), async (req, res) => {
  const { code, description, classification, auto_queue } = req.body;
  const { rows } = await pool.query(
    `INSERT INTO tax_codes (code,description,classification,auto_queue) VALUES ($1,$2,$3,$4) RETURNING *`,
    [code, description, classification, auto_queue]
  );
  res.json(rows[0]);
});
router.patch('/tax-codes/:id', auth, requireRole('admin'), async (req, res) => {
  const { description, classification, auto_queue } = req.body;
  const { rows } = await pool.query(
    `UPDATE tax_codes SET description=$1,classification=$2,auto_queue=$3 WHERE id=$4 RETURNING *`,
    [description, classification, auto_queue, req.params.id]
  );
  res.json(rows[0]);
});

// Payment accounts
router.get('/payment-accounts', auth, async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM payment_accounts WHERE is_active=true ORDER BY name');
  res.json(rows);
});
router.post('/payment-accounts', auth, requireRole('admin'), async (req, res) => {
  const { name, type, used_for, direction } = req.body;
  const { rows } = await pool.query(
    `INSERT INTO payment_accounts (name,type,used_for,direction) VALUES ($1,$2,$3,$4) RETURNING *`,
    [name, type, used_for, direction]
  );
  res.json(rows[0]);
});
router.patch('/payment-accounts/:id', auth, requireRole('admin'), async (req, res) => {
  const { name, type, used_for, direction, is_active } = req.body;
  const { rows } = await pool.query(
    `UPDATE payment_accounts SET name=$1,type=$2,used_for=$3,direction=$4,is_active=$5 WHERE id=$6 RETURNING *`,
    [name, type, used_for, direction, is_active, req.params.id]
  );
  res.json(rows[0]);
});

// Users
router.get('/users', auth, requireRole('admin'), async (req, res) => {
  const { rows } = await pool.query('SELECT id,name,email,role,is_active,created_at FROM users ORDER BY name');
  res.json(rows);
});
router.post('/users', auth, requireRole('admin'), async (req, res) => {
  const { name, email, password, role } = req.body;
  const hash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (name,email,password_hash,role) VALUES ($1,$2,$3,$4) RETURNING id,name,email,role`,
    [name, email, hash, role]
  );
  res.json(rows[0]);
});
router.patch('/users/:id/role', auth, requireRole('admin'), async (req, res) => {
  const { role } = req.body;
  const { rows } = await pool.query(
    `UPDATE users SET role=$1 WHERE id=$2 RETURNING id,name,email,role`, [role, req.params.id]
  );
  res.json(rows[0]);
});

module.exports = router;
