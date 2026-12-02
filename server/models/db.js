const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

const initDB = async () => {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'logistics_officer',
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS tax_codes (
        id SERIAL PRIMARY KEY,
        code VARCHAR(20) UNIQUE NOT NULL,
        description VARCHAR(200),
        classification VARCHAR(20) NOT NULL CHECK (classification IN ('IMPORT','EXPORT','LOCAL')),
        auto_queue VARCHAR(50),
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS payment_accounts (
        id SERIAL PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        type VARCHAR(100),
        used_for TEXT,
        direction VARCHAR(20) CHECK (direction IN ('IMPORT','EXPORT','BOTH')),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS upload_logs (
        id SERIAL PRIMARY KEY,
        file_name VARCHAR(255),
        file_type VARCHAR(10),
        record_type VARCHAR(10) CHECK (record_type IN ('PO','SO')),
        uploaded_by INTEGER REFERENCES users(id),
        detected_import INTEGER DEFAULT 0,
        detected_export INTEGER DEFAULT 0,
        detected_local INTEGER DEFAULT 0,
        detected_partial INTEGER DEFAULT 0,
        status VARCHAR(20) DEFAULT 'processed',
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS import_pos (
        id SERIAL PRIMARY KEY,
        po_number VARCHAR(50) UNIQUE NOT NULL,
        vendor VARCHAR(150),
        incoterms VARCHAR(10),
        po_value NUMERIC(14,2),
        currency VARCHAR(5) DEFAULT 'AED',
        project_code VARCHAR(50),
        tax_code VARCHAR(20),
        expected_date DATE,
        is_partial BOOLEAN DEFAULT false,
        shipment_status VARCHAR(30) DEFAULT 'Pending',
        clearance_status VARCHAR(30) DEFAULT 'Not Started',
        freight_forwarder VARCHAR(100),
        days_outstanding INTEGER DEFAULT 0,
        assigned_officer INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS import_shipment_segments (
        id SERIAL PRIMARY KEY,
        po_id INTEGER REFERENCES import_pos(id) ON DELETE CASCADE,
        segment_number INTEGER NOT NULL,
        bl_awb VARCHAR(100),
        vessel VARCHAR(150),
        quantity_pct VARCHAR(20),
        eta DATE,
        weight VARCHAR(50),
        packages VARCHAR(100),
        arrived BOOLEAN DEFAULT false,
        arrived_at TIMESTAMP,
        notes TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS import_documents (
        id SERIAL PRIMARY KEY,
        po_id INTEGER REFERENCES import_pos(id) ON DELETE CASCADE,
        segment_id INTEGER REFERENCES import_shipment_segments(id),
        doc_type VARCHAR(100),
        file_path VARCHAR(255),
        status VARCHAR(20) DEFAULT 'pending',
        uploaded_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS clearance_records (
        id SERIAL PRIMARY KEY,
        po_id INTEGER REFERENCES import_pos(id) ON DELETE CASCADE,
        segment_id INTEGER REFERENCES import_shipment_segments(id),
        ref_number VARCHAR(50) UNIQUE,
        customs_officer INTEGER REFERENCES users(id),
        total_cost NUMERIC(14,2) DEFAULT 0,
        status VARCHAR(30) DEFAULT 'In Progress',
        completed_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS clearance_activities (
        id SERIAL PRIMARY KEY,
        clearance_id INTEGER REFERENCES clearance_records(id) ON DELETE CASCADE,
        activity_name VARCHAR(100) NOT NULL,
        payment_account_id INTEGER REFERENCES payment_accounts(id),
        reference_number VARCHAR(100),
        amount NUMERIC(14,2),
        payment_date DATE,
        receipt_path VARCHAR(255),
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','done','na')),
        notes TEXT,
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS export_sos (
        id SERIAL PRIMARY KEY,
        so_number VARCHAR(50) UNIQUE NOT NULL,
        customer VARCHAR(150),
        destination VARCHAR(100),
        incoterms VARCHAR(10),
        so_value NUMERIC(14,2),
        currency VARCHAR(5) DEFAULT 'AED',
        project_code VARCHAR(50),
        tax_code VARCHAR(20),
        required_ship_date DATE,
        is_partial BOOLEAN DEFAULT false,
        doc_status VARCHAR(30) DEFAULT 'Not Started',
        assigned_officer INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS export_shipment_segments (
        id SERIAL PRIMARY KEY,
        so_id INTEGER REFERENCES export_sos(id) ON DELETE CASCADE,
        segment_number INTEGER NOT NULL,
        boe_ref VARCHAR(100),
        carrier VARCHAR(150),
        quantity_pct VARCHAR(20),
        departure_date DATE,
        weight VARCHAR(50),
        shipped BOOLEAN DEFAULT false,
        shipped_at TIMESTAMP,
        notes TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS export_documents (
        id SERIAL PRIMARY KEY,
        so_id INTEGER REFERENCES export_sos(id) ON DELETE CASCADE,
        segment_id INTEGER REFERENCES export_shipment_segments(id),
        doc_type VARCHAR(100),
        file_path VARCHAR(255),
        status VARCHAR(20) DEFAULT 'pending',
        uploaded_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS export_activities (
        id SERIAL PRIMARY KEY,
        so_id INTEGER REFERENCES export_sos(id) ON DELETE CASCADE,
        activity_name VARCHAR(100) NOT NULL,
        payment_account_id INTEGER REFERENCES payment_accounts(id),
        reference_number VARCHAR(100),
        amount NUMERIC(14,2),
        payment_date DATE,
        doc_path VARCHAR(255),
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','done','na')),
        notes TEXT,
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await client.query(`
      INSERT INTO tax_codes (code, description, classification, auto_queue) VALUES
        ('IMPVAT','Import VAT / Customs Duty','IMPORT','Import PO Queue'),
        ('EXPZERO','Export Zero-Rated','EXPORT','Export SO Queue'),
        ('STD5','Standard Local 5%','LOCAL','Excluded')
      ON CONFLICT (code) DO NOTHING;

      INSERT INTO payment_accounts (name, type, used_for, direction) VALUES
        ('ALAAN Corporate Card','Corporate Credit Card','DO Payment, MOFA, GCC Certificate','BOTH'),
        ('Dubai Customs CDR','Government Portal','BOE (Import & Export)','BOTH'),
        ('Dubai Customs DR','Government Debit','Duty Deposit','IMPORT'),
        ('DP World Account','Port Authority','Port Charges','BOTH'),
        ('Telegraphic Transfer (TT)','Bank Wire','Freight Invoice','BOTH'),
        ('DCCI Prepaid Account','Chamber of Commerce','Certificate of Origin','EXPORT')
      ON CONFLICT DO NOTHING;
    `);

    console.log('Database initialized successfully');
  } catch (err) {
    console.error('DB init error:', err.message);
  } finally {
    client.release();
  }
};

module.exports = { pool, initDB };
