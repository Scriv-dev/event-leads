import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

export type DB = Database.Database;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  business_name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  vat_registered INTEGER NOT NULL DEFAULT 0,
  vat_rate_percent INTEGER NOT NULL DEFAULT 20,
  deposit_percent INTEGER NOT NULL DEFAULT 25,
  deposit_min_pence INTEGER NOT NULL DEFAULT 2500,
  balance_due_days_before INTEGER NOT NULL DEFAULT 7,
  hold_minutes INTEGER NOT NULL DEFAULT 30,
  max_wind_mph INTEGER NOT NULL DEFAULT 24,
  weather_policy TEXT NOT NULL DEFAULT 'full_refund',
  cancellation_free_days INTEGER NOT NULL DEFAULT 14,
  cancellation_fee_percent INTEGER NOT NULL DEFAULT 50
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_pence INTEGER NOT NULL CHECK (price_pence >= 0),
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  size_text TEXT NOT NULL DEFAULT '',
  suitable_for TEXT NOT NULL DEFAULT '',
  indoor_ok INTEGER NOT NULL DEFAULT 0,
  pipa_tag TEXT NOT NULL DEFAULT '',
  pipa_expiry TEXT,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS delivery_zones (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  outward_codes TEXT NOT NULL,
  charge_pence INTEGER NOT NULL DEFAULT 0 CHECK (charge_pence >= 0),
  min_order_pence INTEGER NOT NULL DEFAULT 0 CHECK (min_order_pence >= 0)
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  event_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','confirmed','cancelled')),
  hold_expires_at TEXT,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  address_line TEXT NOT NULL,
  postcode TEXT NOT NULL,
  zone_id INTEGER REFERENCES delivery_zones(id),
  surface TEXT NOT NULL,
  site_checks TEXT NOT NULL DEFAULT '{}',
  signed_name TEXT NOT NULL,
  marketing_opt_in INTEGER NOT NULL DEFAULT 0,
  items_pence INTEGER NOT NULL,
  delivery_pence INTEGER NOT NULL,
  total_pence INTEGER NOT NULL,
  vat_pence INTEGER NOT NULL,
  deposit_pence INTEGER NOT NULL,
  paid_pence INTEGER NOT NULL DEFAULT 0,
  payment_mode TEXT NOT NULL CHECK (payment_mode IN ('stripe','simulated')),
  stripe_checkout_session_id TEXT,
  stripe_customer_id TEXT,
  stripe_payment_method_id TEXT,
  balance_payment_link TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS bookings_product_date ON bookings(product_id, event_date, status);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY,
  booking_ref TEXT,
  kind TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email','sms')),
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('sent','test','failed')),
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS messages_booking ON messages(booking_ref, kind);
`;

// Columns added after the first version. Added to older databases on start-up.
const ADDED_COLUMNS: [table: string, column: string, definition: string][] = [
  ["bookings", "reminder_sent_at", "TEXT"],
  ["bookings", "balance_attempted_on", "TEXT"],
];

function migrate(db: Database.Database) {
  for (const [table, column, definition] of ADDED_COLUMNS) {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some((c) => c.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

const SEED = `
INSERT INTO settings (id, business_name, phone, email, vat_registered)
VALUES (1, 'Demo Bouncy Castle Hire', '0114 000 0000', 'bookings@example.com', 1);

INSERT INTO products (slug, name, description, price_pence, quantity, size_text, suitable_for, indoor_ok, pipa_tag, pipa_expiry) VALUES
('princess-castle', 'Princess Castle', 'Pink and purple castle with a covered roof.', 7500, 1, '12ft x 15ft', 'Ages 3-10', 1, 'DEMO-0001', '2027-06-30'),
('superhero-castle', 'Superhero Castle', 'Bright castle with a superhero theme and covered roof.', 7500, 2, '12ft x 15ft', 'Ages 3-10', 1, 'DEMO-0002', '2027-03-31'),
('assault-course', '30ft Assault Course', 'Race your friends through tunnels, pop-ups and a slide.', 15000, 1, '30ft x 10ft', 'Ages 5+ and adults', 0, 'DEMO-0003', '2027-01-15'),
('toddler-soft-play', 'Toddler Soft Play Set', 'Soft play shapes and a small ball pond.', 6000, 3, '3m x 3m', 'Ages 0-4', 1, '', NULL);

INSERT INTO delivery_zones (name, outward_codes, charge_pence, min_order_pence) VALUES
('Sheffield central', 'S1,S2,S3,S4,S5,S6,S7,S8,S9,S10,S11,S12,S13,S14,S17', 0, 0),
('Rotherham and Maltby', 'S60,S61,S62,S63,S65,S66', 1500, 7500),
('Barnsley and Doncaster', 'S70,S71,S72,S73,S74,S75,DN1,DN2,DN3,DN4,DN5', 2500, 10000);
`;

declare global {
  // eslint-disable-next-line no-var
  var __hireDb: DB | undefined;
}

export function openDb(file: string): DB {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  db.exec(SCHEMA);
  migrate(db);
  const hasSettings = db.prepare("SELECT 1 FROM settings WHERE id = 1").get();
  if (!hasSettings) db.exec(SEED);
  return db;
}

export function getDb(): DB {
  if (!globalThis.__hireDb) {
    const file = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "app.db");
    globalThis.__hireDb = openDb(file);
  }
  return globalThis.__hireDb;
}
