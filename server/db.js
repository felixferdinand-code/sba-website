import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '..', '.env.local') })
dotenv.config({ path: path.join(__dirname, '..', '.env') })

const connectionString = process.env.SUPABASE_DB_URL || process.env.DATABASE_URL
export const dbConfigError = connectionString
  ? null
  : 'SUPABASE_DB_URL atau DATABASE_URL belum diatur di environment server.'

const { Pool } = pg
export const pool = new Pool({
  connectionString: connectionString || 'postgresql://localhost/postgres',
  ssl: connectionString ? { rejectUnauthorized: false } : false,
  // Serverless (Vercel) membuka banyak instance sekaligus; batasi koneksi per instance.
  max: Number(process.env.PG_POOL_MAX) || (process.env.VERCEL ? 1 : 5),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 15000,
})

pool.on('error', (err) => {
  console.error('[PG POOL]', err.message)
})

const ID_TABLES = new Set(['users', 'products', 'projects', 'leads', 'followups', 'quotations', 'quotation_items'])

function toPg(sql) {
  let text = sql.replace(/datetime\('now'\)/g, 'NOW()')
  const insert = /^\s*INSERT\s+INTO\s+"?([a-z_]+)"?/i.exec(text)
  if (insert && ID_TABLES.has(insert[1].toLowerCase()) && !/\breturning\b/i.test(text)) {
    text = text + ' RETURNING id'
  }
  let index = 0
  text = text.replace(/\?/g, () => `$${++index}`)
  return text
}

function paramsOf(params) {
  return params.map((value) => (value === undefined ? null : value))
}

const db = {
  prepare(sql) {
    const text = toPg(sql)
    return {
      async get(...params) {
        const result = await pool.query(text, paramsOf(params))
        return result.rows[0]
      },
      async all(...params) {
        const result = await pool.query(text, paramsOf(params))
        return result.rows
      },
      async run(...params) {
        const result = await pool.query(text, paramsOf(params))
        return {
          changes: result.rowCount || 0,
          lastInsertRowid: result.rows?.[0]?.id,
        }
      },
    }
  },
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('material','prefabrikasi','jasa')),
  subcategory TEXT NOT NULL DEFAULT '',
  short_desc TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  price DOUBLE PRECISION NOT NULL DEFAULT 0,
  product_price DOUBLE PRECISION NOT NULL DEFAULT 0,
  service_price DOUBLE PRECISION NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'unit',
  min_order INTEGER NOT NULL DEFAULT 1,
  specs TEXT NOT NULL DEFAULT '[]',
  bom TEXT NOT NULL DEFAULT '[]',
  custom_config TEXT NOT NULL DEFAULT '{}',
  image_url TEXT NOT NULL DEFAULT '',
  featured INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS projects (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  client TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  year INTEGER NOT NULL,
  category TEXT NOT NULL DEFAULT 'Konstruksi',
  description TEXT NOT NULL DEFAULT '',
  scope TEXT NOT NULL DEFAULT '[]',
  image_url TEXT NOT NULL DEFAULT '',
  featured INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leads (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'Kontak',
  status TEXT NOT NULL DEFAULT 'New Lead'
    CHECK (status IN ('New Lead','Contacted','Quotation Sent','Deal','Cancelled')),
  product_interest TEXT NOT NULL DEFAULT '',
  budget DOUBLE PRECISION NOT NULL DEFAULT 0,
  assigned_to TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS followups (
  id SERIAL PRIMARY KEY,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'Catatan',
  note TEXT NOT NULL,
  created_by TEXT NOT NULL DEFAULT 'Admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quotations (
  id SERIAL PRIMARY KEY,
  number TEXT NOT NULL UNIQUE,
  token TEXT NOT NULL UNIQUE,
  lead_id INTEGER REFERENCES leads(id) ON DELETE SET NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL DEFAULT '',
  customer_phone TEXT NOT NULL DEFAULT '',
  customer_company TEXT NOT NULL DEFAULT '',
  project_name TEXT NOT NULL DEFAULT '',
  project_location TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  subtotal DOUBLE PRECISION NOT NULL DEFAULT 0,
  product_subtotal DOUBLE PRECISION NOT NULL DEFAULT 0,
  service_subtotal DOUBLE PRECISION NOT NULL DEFAULT 0,
  default_product_subtotal DOUBLE PRECISION NOT NULL DEFAULT 0,
  default_service_subtotal DOUBLE PRECISION NOT NULL DEFAULT 0,
  discount DOUBLE PRECISION NOT NULL DEFAULT 0,
  discount_percent DOUBLE PRECISION NOT NULL DEFAULT 0,
  tax_rate DOUBLE PRECISION NOT NULL DEFAULT 11,
  tax_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
  total DOUBLE PRECISION NOT NULL DEFAULT 0,
  ai_analysis TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Draft'
    CHECK (status IN ('Draft','Sent','Accepted','Rejected','Expired')),
  valid_until DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quotation_items (
  id SERIAL PRIMARY KEY,
  quotation_id INTEGER NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
  product_id INTEGER,
  name TEXT NOT NULL,
  sku TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'material',
  unit TEXT NOT NULL DEFAULT 'unit',
  price DOUBLE PRECISION NOT NULL,
  product_price DOUBLE PRECISION NOT NULL DEFAULT 0,
  service_price DOUBLE PRECISION NOT NULL DEFAULT 0,
  qty DOUBLE PRECISION NOT NULL,
  product_total DOUBLE PRECISION NOT NULL DEFAULT 0,
  service_total DOUBLE PRECISION NOT NULL DEFAULT 0,
  customization TEXT NOT NULL DEFAULT '',
  line_total DOUBLE PRECISION NOT NULL
);

CREATE TABLE IF NOT EXISTS project_milestones (
  id SERIAL PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL DEFAULT 1,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  weight DOUBLE PRECISION NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Not Started'
    CHECK (status IN ('Not Started','In Progress','Completed','Delayed')),
  progress DOUBLE PRECISION NOT NULL DEFAULT 0
    CHECK (progress >= 0 AND progress <= 100),
  planned_start DATE,
  planned_end DATE,
  actual_start DATE,
  actual_end DATE,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, seq)
);

CREATE TABLE IF NOT EXISTS quotation_milestones (
  id SERIAL PRIMARY KEY,
  quotation_id INTEGER NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL DEFAULT 1,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  weight DOUBLE PRECISION NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Not Started'
    CHECK (status IN ('Not Started','In Progress','Completed','Delayed')),
  progress DOUBLE PRECISION NOT NULL DEFAULT 0
    CHECK (progress >= 0 AND progress <= 100),
  planned_start DATE,
  planned_end DATE,
  actual_start DATE,
  actual_end DATE,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (quotation_id, seq)
);

-- Migrasi aman untuk database yang sudah berjalan
ALTER TABLE products ADD COLUMN IF NOT EXISTS product_price DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS service_price DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS custom_config TEXT NOT NULL DEFAULT '{}';
UPDATE products SET service_price = price, product_price = 0
  WHERE category = 'jasa' AND product_price = 0 AND service_price = 0 AND price > 0;
UPDATE products SET product_price = price, service_price = 0
  WHERE category <> 'jasa' AND product_price = 0 AND service_price = 0 AND price > 0;

ALTER TABLE quotation_items ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'material';
ALTER TABLE quotation_items ADD COLUMN IF NOT EXISTS product_price DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE quotation_items ADD COLUMN IF NOT EXISTS service_price DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE quotation_items ADD COLUMN IF NOT EXISTS product_total DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE quotation_items ADD COLUMN IF NOT EXISTS service_total DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE quotation_items ADD COLUMN IF NOT EXISTS customization TEXT NOT NULL DEFAULT '';

UPDATE quotation_items qi
  SET category = COALESCE((SELECT p.category FROM products p WHERE p.id = qi.product_id), qi.category)
  WHERE qi.product_id IS NOT NULL;
UPDATE quotation_items SET service_price = price, service_total = line_total, product_price = 0, product_total = 0
  WHERE category = 'jasa' AND service_price = 0 AND service_total = 0 AND product_price = 0 AND product_total = 0 AND price > 0;
UPDATE quotation_items SET product_price = price, product_total = line_total
  WHERE category <> 'jasa' AND service_price = 0 AND service_total = 0 AND product_price = 0 AND product_total = 0 AND price > 0;

ALTER TABLE quotations ADD COLUMN IF NOT EXISTS product_subtotal DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS service_subtotal DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS default_product_subtotal DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS default_service_subtotal DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS ai_analysis TEXT NOT NULL DEFAULT '';

UPDATE quotations q
  SET product_subtotal = x.pt, service_subtotal = x.st,
      default_product_subtotal = x.pt, default_service_subtotal = x.st
  FROM (
    SELECT quotation_id, COALESCE(SUM(product_total), 0)::float8 AS pt, COALESCE(SUM(service_total), 0)::float8 AS st
    FROM quotation_items GROUP BY quotation_id
  ) x
  WHERE q.id = x.quotation_id AND q.product_subtotal = 0 AND q.service_subtotal = 0
    AND q.default_product_subtotal = 0 AND q.default_service_subtotal = 0;
UPDATE quotations SET product_subtotal = subtotal, default_product_subtotal = subtotal
  WHERE subtotal > 0 AND product_subtotal = 0 AND service_subtotal = 0
    AND default_product_subtotal = 0 AND default_service_subtotal = 0;

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_followups_lead ON followups(lead_id);
CREATE INDEX IF NOT EXISTS idx_quotation_items_q ON quotation_items(quotation_id);
CREATE INDEX IF NOT EXISTS idx_quotations_lead ON quotations(lead_id);
CREATE INDEX IF NOT EXISTS idx_quotations_user ON quotations(user_id);
CREATE INDEX IF NOT EXISTS idx_milestones_project ON project_milestones(project_id);
CREATE INDEX IF NOT EXISTS idx_qmilestones_quotation ON quotation_milestones(quotation_id);
`

let schemaReady = null

export async function ensureSchema() {
  if (dbConfigError) {
    const error = new Error(dbConfigError)
    error.code = 'DB_CONFIG'
    throw error
  }
  if (!schemaReady) {
    schemaReady = pool.query(SCHEMA).catch((err) => {
      schemaReady = null
      throw err
    })
  }
  await schemaReady
}

export { db }
export default db
