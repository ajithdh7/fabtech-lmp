const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { pool } = require('../models/db');
const { auth } = require('../middleware/auth');

const uploadDir = path.join(__dirname, '../uploads/docs');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const docUpload = multer({ storage: multer.diskStorage({ destination: uploadDir, filename: (req,file,cb)=>cb(null,`${Date.now()}-${file.originalname}`) }) });

// PO list
router.get('/pos', auth, async (req, res) => {
  const { status, partial } = req.query;
  let q = `SELECT p.*, u.name as officer_name,
    (SELECT COUNT(*) FROM import_shipment_segments WHERE po_id=p.id) as total_segments,
    (SELECT COUNT(*) FROM import_shipment_segments WHERE po_id=p.id AND arrived=true) as arrived_segments
    FROM import_pos p LEFT JOIN users u ON p.assigned_officer=u.id WHERE 1=1`;
  const params = [];
  if (status) { params.push(status); q += ` AND p.shipment_status=$${params.length}`; }
  if (partial === 'true') { q += ` AND p.is_partial=true`; }
  q += ' ORDER BY p.created_at DESC';
  const { rows } = await pool.query(q, params);
  res.json(rows);
});

// PO detail
router.get('/pos/:id', auth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT p.*, u.name as officer_name FROM import_pos p LEFT JOIN users u ON p.assigned_officer=u.id WHERE p.id=$1`,
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ error: 'PO not found' });
  const { rows: segments } = await pool.query(
    'SELECT * FROM import_shipment_segments WHERE po_id=$1 ORDER BY segment_number', [req.params.id]
  );
  const { rows: docs } = await pool.query('SELECT * FROM import_documents WHERE po_id=$1', [req.params.id]);
  res.json({ ...rows[0], segments, documents: docs });
});

// Update shipment status
router.patch('/pos/:id/shipment', auth, async (req, res) => {
  const { shipment_status, is_partial, freight_forwarder } = req.body;
  const { rows } = await pool.query(
    `UPDATE import_pos SET shipment_status=$1, is_partial=$2, freight_forwarder=$3, updated_at=NOW() WHERE id=$4 RETURNING *`,
    [shipment_status, is_partial, freight_forwarder, req.params.id]
  );
  res.json(rows[0]);
});

// Add shipment segment
router.post('/pos/:id/segments', auth, async (req, res) => {
  const { segment_number, bl_awb, vessel, quantity_pct, eta, weight, packages, notes } = req.body;
  await pool.query(`UPDATE import_pos SET is_partial=true, shipment_status='Partial', updated_at=NOW() WHERE id=$1`, [req.params.id]);
  const { rows } = await pool.query(
    `INSERT INTO import_shipment_segments (po_id,segment_number,bl_awb,vessel,quantity_pct,eta,weight,packages,notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [req.params.id, segment_number, bl_awb, vessel, quantity_pct, eta, weight, packages, notes]
  );
  res.json(rows[0]);
});

// Mark segment arrived
router.patch('/pos/:id/segments/:segId/arrived', auth, async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE import_shipment_segments SET arrived=true, arrived_at=NOW() WHERE id=$1 AND po_id=$2 RETURNING *`,
    [req.params.segId, req.params.id]
  );
  // Check if all segments arrived
  const { rows: allSegs } = await pool.query(
    'SELECT * FROM import_shipment_segments WHERE po_id=$1', [req.params.id]
  );
  const allArrived = allSegs.every(s => s.arrived);
  if (allArrived) {
    await pool.query(`UPDATE import_pos SET shipment_status='Arrived', updated_at=NOW() WHERE id=$1`, [req.params.id]);
  }
  res.json(rows[0]);
});

// Upload document
router.post('/pos/:id/documents', auth, docUpload.single('file'), async (req, res) => {
  const { doc_type, segment_id } = req.body;
  const file_path = req.file ? `/uploads/docs/${req.file.filename}` : null;
  const { rows } = await pool.query(
    `INSERT INTO import_documents (po_id, segment_id, doc_type, file_path, status) VALUES ($1,$2,$3,$4,'uploaded') RETURNING *`,
    [req.params.id, segment_id || null, doc_type, file_path]
  );
  res.json(rows[0]);
});

// Convert to clearance (per segment or full)
router.post('/pos/:id/convert', auth, async (req, res) => {
  const { segment_id } = req.body;
  const { rows: po } = await pool.query('SELECT * FROM import_pos WHERE id=$1', [req.params.id]);
  if (!po.length) return res.status(404).json({ error: 'PO not found' });

  const suffix = segment_id ? `-S${segment_id}` : '';
  const refNum = `CLR-${new Date().getFullYear()}-${po[0].po_number.split('-').pop()}${suffix}`;

  const { rows } = await pool.query(
    `INSERT INTO clearance_records (po_id, segment_id, ref_number, customs_officer)
     VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING *`,
    [req.params.id, segment_id || null, refNum, req.user.id]
  );

  if (rows.length) {
    const activities = ['DO Payment','MOFA / Duty Exemption','BOE (Customs Declaration)','Duty Deposit','Port Charges','Freight Invoice'];
    const accounts = { 'DO Payment':1,'MOFA / Duty Exemption':1,'BOE (Customs Declaration)':2,'Duty Deposit':3,'Port Charges':4,'Freight Invoice':5 };
    for (const act of activities) {
      await pool.query(
        `INSERT INTO clearance_activities (clearance_id, activity_name, payment_account_id) VALUES ($1,$2,$3)`,
        [rows[0].id, act, accounts[act] || 1]
      );
    }
    await pool.query(`UPDATE import_pos SET clearance_status='In Progress' WHERE id=$1`, [req.params.id]);
  }
  res.json(rows[0] || { message: 'Clearance already exists' });
});

// Clearance list
router.get('/clearance', auth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT c.*, p.po_number, p.vendor, p.project_code, p.is_partial, u.name as officer_name,
     s.segment_number, s.quantity_pct,
     (SELECT COUNT(*) FROM clearance_activities WHERE clearance_id=c.id AND status='done') as done_count,
     (SELECT COUNT(*) FROM clearance_activities WHERE clearance_id=c.id) as total_count
     FROM clearance_records c
     JOIN import_pos p ON c.po_id=p.id
     LEFT JOIN users u ON c.customs_officer=u.id
     LEFT JOIN import_shipment_segments s ON c.segment_id=s.id
     ORDER BY c.created_at DESC`
  );
  res.json(rows);
});

// Clearance detail
router.get('/clearance/:id', auth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT c.*, p.po_number, p.vendor, p.project_code, p.incoterms, p.po_value, p.currency, p.is_partial,
     u.name as officer_name, s.segment_number, s.quantity_pct, s.bl_awb
     FROM clearance_records c JOIN import_pos p ON c.po_id=p.id
     LEFT JOIN users u ON c.customs_officer=u.id
     LEFT JOIN import_shipment_segments s ON c.segment_id=s.id WHERE c.id=$1`,
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ error: 'Clearance not found' });
  const { rows: activities } = await pool.query(
    `SELECT ca.*, pa.name as account_name FROM clearance_activities ca
     LEFT JOIN payment_accounts pa ON ca.payment_account_id=pa.id WHERE ca.clearance_id=$1 ORDER BY ca.id`,
    [req.params.id]
  );
  res.json({ ...rows[0], activities });
});

// Update activity
router.patch('/clearance/:id/activity/:actId', auth, async (req, res) => {
  const { status, reference_number, amount, payment_date, notes } = req.body;
  const { rows } = await pool.query(
    `UPDATE clearance_activities SET status=$1, reference_number=$2, amount=$3, payment_date=$4, notes=$5, updated_at=NOW()
     WHERE id=$6 AND clearance_id=$7 RETURNING *`,
    [status, reference_number, amount, payment_date, notes, req.params.actId, req.params.id]
  );
  await pool.query(
    `UPDATE clearance_records SET total_cost=(SELECT COALESCE(SUM(amount),0) FROM clearance_activities WHERE clearance_id=$1 AND status='done'), updated_at=NOW() WHERE id=$1`,
    [req.params.id]
  );
  res.json(rows[0]);
});

// Complete clearance
router.post('/clearance/:id/complete', auth, async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE clearance_records SET status='Cleared', completed_at=NOW(), updated_at=NOW() WHERE id=$1 RETURNING *`,
    [req.params.id]
  );
  // Check if all clearances for this PO are done
  const { rows: allClr } = await pool.query(
    'SELECT * FROM clearance_records WHERE po_id=$1', [rows[0].po_id]
  );
  if (allClr.every(c => c.status === 'Cleared')) {
    await pool.query(`UPDATE import_pos SET clearance_status='Cleared' WHERE id=$1`, [rows[0].po_id]);
  }
  res.json(rows[0]);
});

module.exports = router;
