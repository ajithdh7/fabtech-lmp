const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { pool } = require('../models/db');
const { auth } = require('../middleware/auth');

const uploadDir = path.join(__dirname, '../uploads/docs');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const docUpload = multer({ storage: multer.diskStorage({ destination: uploadDir, filename: (req,file,cb)=>cb(null,`${Date.now()}-${file.originalname}`) }) });

// SO list
router.get('/sos', auth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT s.*, u.name as officer_name,
     (CURRENT_DATE - s.required_ship_date::date) * -1 as days_left,
     (SELECT COUNT(*) FROM export_shipment_segments WHERE so_id=s.id) as total_segments,
     (SELECT COUNT(*) FROM export_shipment_segments WHERE so_id=s.id AND shipped=true) as shipped_segments
     FROM export_sos s LEFT JOIN users u ON s.assigned_officer=u.id ORDER BY s.required_ship_date ASC`
  );
  res.json(rows);
});

// SO detail
router.get('/sos/:id', auth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT s.*, u.name as officer_name FROM export_sos s LEFT JOIN users u ON s.assigned_officer=u.id WHERE s.id=$1`,
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ error: 'SO not found' });
  const { rows: segments } = await pool.query(
    'SELECT * FROM export_shipment_segments WHERE so_id=$1 ORDER BY segment_number', [req.params.id]
  );
  const { rows: docs } = await pool.query('SELECT * FROM export_documents WHERE so_id=$1', [req.params.id]);
  const { rows: activities } = await pool.query(
    `SELECT ea.*, pa.name as account_name FROM export_activities ea
     LEFT JOIN payment_accounts pa ON ea.payment_account_id=pa.id WHERE ea.so_id=$1 ORDER BY ea.id`,
    [req.params.id]
  );
  res.json({ ...rows[0], segments, documents: docs, activities });
});

// Add export segment
router.post('/sos/:id/segments', auth, async (req, res) => {
  const { segment_number, boe_ref, carrier, quantity_pct, departure_date, weight, notes } = req.body;
  await pool.query(`UPDATE export_sos SET is_partial=true, updated_at=NOW() WHERE id=$1`, [req.params.id]);
  const { rows } = await pool.query(
    `INSERT INTO export_shipment_segments (so_id, segment_number, boe_ref, carrier, quantity_pct, departure_date, weight, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [req.params.id, segment_number, boe_ref, carrier, quantity_pct, departure_date, weight, notes]
  );
  res.json(rows[0]);
});

// Mark segment shipped
router.patch('/sos/:id/segments/:segId/shipped', auth, async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE export_shipment_segments SET shipped=true, shipped_at=NOW() WHERE id=$1 AND so_id=$2 RETURNING *`,
    [req.params.segId, req.params.id]
  );
  const { rows: allSegs } = await pool.query(
    'SELECT * FROM export_shipment_segments WHERE so_id=$1', [req.params.id]
  );
  if (allSegs.every(s => s.shipped)) {
    await pool.query(`UPDATE export_sos SET doc_status='Completed', updated_at=NOW() WHERE id=$1`, [req.params.id]);
  }
  res.json(rows[0]);
});

// Init activities
router.post('/sos/:id/init-activities', auth, async (req, res) => {
  const activities = [
    { name: 'BOE (Export Declaration)', account: 2 },
    { name: 'Port Charges', account: 4 },
    { name: 'Freight Invoice', account: 5 },
    { name: 'Certificate of Origin', account: 6 },
    { name: 'GCC Certificate', account: 1 },
  ];
  for (const act of activities) {
    await pool.query(
      `INSERT INTO export_activities (so_id, activity_name, payment_account_id) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`,
      [req.params.id, act.name, act.account]
    );
  }
  await pool.query(`UPDATE export_sos SET doc_status='In Progress' WHERE id=$1`, [req.params.id]);
  const { rows } = await pool.query(
    `SELECT ea.*, pa.name as account_name FROM export_activities ea
     LEFT JOIN payment_accounts pa ON ea.payment_account_id=pa.id WHERE ea.so_id=$1 ORDER BY ea.id`,
    [req.params.id]
  );
  res.json(rows);
});

// Update activity
router.patch('/sos/:id/activity/:actId', auth, async (req, res) => {
  const { status, reference_number, amount, payment_date, notes } = req.body;
  const { rows } = await pool.query(
    `UPDATE export_activities SET status=$1, reference_number=$2, amount=$3, payment_date=$4, notes=$5, updated_at=NOW()
     WHERE id=$6 AND so_id=$7 RETURNING *`,
    [status, reference_number, amount, payment_date, notes, req.params.actId, req.params.id]
  );
  res.json(rows[0]);
});

// Upload document
router.post('/sos/:id/documents', auth, docUpload.single('file'), async (req, res) => {
  const { doc_type, segment_id } = req.body;
  const file_path = req.file ? `/uploads/docs/${req.file.filename}` : null;
  const { rows } = await pool.query(
    `INSERT INTO export_documents (so_id, segment_id, doc_type, file_path, status) VALUES ($1,$2,$3,$4,'uploaded') RETURNING *`,
    [req.params.id, segment_id || null, doc_type, file_path]
  );
  res.json(rows[0]);
});

// Complete SO
router.post('/sos/:id/complete', auth, async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE export_sos SET doc_status='Completed', updated_at=NOW() WHERE id=$1 RETURNING *`,
    [req.params.id]
  );
  res.json(rows[0]);
});

module.exports = router;
