// costs.js
const router = require('express').Router();
const { pool } = require('../models/db');
const { auth } = require('../middleware/auth');

router.get('/import/:clearanceId', auth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ca.*,pa.name as account_name FROM clearance_activities ca
     LEFT JOIN payment_accounts pa ON ca.payment_account_id=pa.id
     WHERE ca.clearance_id=$1 ORDER BY ca.id`,
    [req.params.clearanceId]
  );
  const total = rows.filter(r=>r.status==='done').reduce((s,r)=>s+parseFloat(r.amount||0),0);
  res.json({ activities: rows, total });
});

router.get('/export/:soId', auth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ea.*,pa.name as account_name FROM export_activities ea
     LEFT JOIN payment_accounts pa ON ea.payment_account_id=pa.id
     WHERE ea.so_id=$1 ORDER BY ea.id`,
    [req.params.soId]
  );
  const total = rows.filter(r=>r.status==='done').reduce((s,r)=>s+parseFloat(r.amount||0),0);
  res.json({ activities: rows, total });
});

module.exports = router;
