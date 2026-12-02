const router = require('express').Router();
const multer = require('multer');
const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');
const { pool } = require('../models/db');
const { auth } = require('../middleware/auth');

const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage, limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760 } });

// Detect POs from parsed rows
async function detectPOs(rows) {
  const { rows: taxCodes } = await pool.query('SELECT code, classification FROM tax_codes');
  const taxMap = Object.fromEntries(taxCodes.map(t => [t.code.toUpperCase(), t.classification]));

  const results = { import: [], export: [], local: [] };
  for (const row of rows) {
    const taxCode = (row['TaxCode'] || row['Tax Code'] || row['tax_code'] || '').toString().toUpperCase();
    const isImportUDF = row['Import'] === true || row['Import'] === 'TRUE' || row['U_Import'] === 'Y';
    const isExportUDF = row['Export'] === true || row['Export'] === 'TRUE' || row['U_Export'] === 'Y';
    const classification = taxMap[taxCode] || (isImportUDF ? 'IMPORT' : isExportUDF ? 'EXPORT' : 'LOCAL');

    const record = {
      po_number: row['DocNum'] || row['PO Number'] || row['po_number'] || `PO-${Date.now()}`,
      vendor: row['CardName'] || row['Vendor'] || row['vendor'] || '',
      incoterms: row['Incoterms'] || row['incoterms'] || 'EXW',
      po_value: parseFloat(row['DocTotal'] || row['Value'] || 0),
      currency: row['DocCurrency'] || row['Currency'] || 'AED',
      project_code: row['U_ProjectCode'] || row['Project'] || '',
      tax_code: taxCode,
      expected_date: row['DocDueDate'] || row['Expected Date'] || null,
    };

    if (classification === 'IMPORT') results.import.push(record);
    else if (classification === 'EXPORT') results.export.push(record);
    else results.local.push(record);
  }
  return results;
}

router.post('/po', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const wb = XLSX.readFile(req.file.path);
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws);
    const detected = await detectPOs(rows);

    // Insert detected import POs
    for (const po of detected.import) {
      await pool.query(
        `INSERT INTO import_pos (po_number,vendor,incoterms,po_value,currency,project_code,tax_code,expected_date)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (po_number) DO NOTHING`,
        [po.po_number, po.vendor, po.incoterms, po.po_value, po.currency, po.project_code, po.tax_code, po.expected_date]
      );
    }

    // Log upload
    await pool.query(
      `INSERT INTO upload_logs (file_name,file_type,record_type,uploaded_by,detected_import,detected_export,detected_local)
       VALUES ($1,$2,'PO',$3,$4,$5,$6)`,
      [req.file.originalname, path.extname(req.file.originalname).replace('.',''), req.user.id,
       detected.import.length, detected.export.length, detected.local.length]
    );

    res.json({
      message: 'File processed',
      detected: {
        import: detected.import.length,
        export: detected.export.length,
        local: detected.local.length,
        total: rows.length
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/so', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const wb = XLSX.readFile(req.file.path);
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws);
    const detected = await detectPOs(rows);

    for (const so of detected.export) {
      await pool.query(
        `INSERT INTO export_sos (so_number,customer,destination,incoterms,so_value,currency,project_code,tax_code,required_ship_date)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (so_number) DO NOTHING`,
        [so.po_number, so.vendor, '', so.incoterms, so.po_value, so.currency, so.project_code, so.tax_code, so.expected_date]
      );
    }

    await pool.query(
      `INSERT INTO upload_logs (file_name,file_type,record_type,uploaded_by,detected_import,detected_export,detected_local)
       VALUES ($1,$2,'SO',$3,$4,$5,$6)`,
      [req.file.originalname, path.extname(req.file.originalname).replace('.',''), req.user.id,
       detected.import.length, detected.export.length, detected.local.length]
    );

    res.json({ message: 'File processed', detected: { import: detected.import.length, export: detected.export.length, local: detected.local.length } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/history', auth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ul.*, u.name as uploaded_by_name FROM upload_logs ul
     LEFT JOIN users u ON ul.uploaded_by=u.id ORDER BY ul.created_at DESC LIMIT 50`
  );
  res.json(rows);
});

module.exports = router;
