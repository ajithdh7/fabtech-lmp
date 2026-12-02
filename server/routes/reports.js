const router = require('express').Router();
const { pool } = require('../models/db');
const { auth } = require('../middleware/auth');

router.get('/dashboard/stats', auth, async (req, res) => {
  const [activePOs, clearances, activeSOs, costs] = await Promise.all([
    pool.query(`SELECT COUNT(*) FROM import_pos WHERE clearance_status != 'Cleared'`),
    pool.query(`SELECT COUNT(*) FROM clearance_records WHERE status='In Progress'`),
    pool.query(`SELECT COUNT(*) FROM export_sos WHERE doc_status != 'Completed'`),
    pool.query(`SELECT COALESCE(SUM(total_cost),0) as total FROM clearance_records WHERE EXTRACT(MONTH FROM created_at)=EXTRACT(MONTH FROM NOW())`),
  ]);
  res.json({
    active_import_pos: parseInt(activePOs.rows[0].count),
    clearances_in_progress: parseInt(clearances.rows[0].count),
    active_export_sos: parseInt(activeSOs.rows[0].count),
    total_costs_month: parseFloat(costs.rows[0].total),
  });
});

router.get('/import', auth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT p.po_number,p.vendor,p.project_code,p.incoterms,p.po_value,p.currency,
     p.clearance_status,c.total_cost,c.status as clearance_record_status,c.completed_at
     FROM import_pos p LEFT JOIN clearance_records c ON c.po_id=p.id ORDER BY p.created_at DESC`
  );
  res.json(rows);
});

router.get('/export', auth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT s.so_number,s.customer,s.destination,s.project_code,s.incoterms,s.so_value,s.currency,
     s.doc_status,s.required_ship_date,
     COALESCE((SELECT SUM(amount) FROM export_activities WHERE so_id=s.id AND status='done'),0) as total_cost
     FROM export_sos s ORDER BY s.required_ship_date ASC`
  );
  res.json(rows);
});

router.get('/cost-allocation', auth, async (req, res) => {
  const { rows: impRows } = await pool.query(
    `SELECT p.project_code, COALESCE(SUM(c.total_cost),0) as import_cost
     FROM import_pos p LEFT JOIN clearance_records c ON c.po_id=p.id GROUP BY p.project_code`
  );
  const { rows: expRows } = await pool.query(
    `SELECT s.project_code, COALESCE(SUM(ea.amount),0) as export_cost
     FROM export_sos s LEFT JOIN export_activities ea ON ea.so_id=s.id AND ea.status='done' GROUP BY s.project_code`
  );
  const merged = {};
  impRows.forEach(r=>{ merged[r.project_code]={project_code:r.project_code,import_cost:parseFloat(r.import_cost),export_cost:0}; });
  expRows.forEach(r=>{ if(merged[r.project_code]) merged[r.project_code].export_cost=parseFloat(r.export_cost); else merged[r.project_code]={project_code:r.project_code,import_cost:0,export_cost:parseFloat(r.export_cost)}; });
  res.json(Object.values(merged).map(r=>({...r,total:r.import_cost+r.export_cost})));
});

module.exports = router;
