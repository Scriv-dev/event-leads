import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./auth";

// Node's built-in SQLite, wrapped so the rest of the app keeps a small, familiar interface:
// prepare/exec, pragma, and transaction(fn)() / transaction(fn).immediate().
type Transaction<T> = (() => T) & { immediate: () => T };

export class DB {
  private readonly raw: DatabaseSync;
  private depth = 0;

  constructor(file: string) {
    this.raw = new DatabaseSync(file);
  }

  prepare(sql: string) {
    return this.raw.prepare(sql);
  }

  exec(sql: string): void {
    this.raw.exec(sql);
  }

  pragma(setting: string): void {
    this.raw.exec(`PRAGMA ${setting}`);
  }

  close(): void {
    this.raw.close();
  }

  transaction<T>(fn: () => T): Transaction<T> {
    const run = (begin: string): T => {
      if (this.depth > 0) return fn(); // already inside a transaction: join it
      this.raw.exec(begin);
      this.depth++;
      try {
        const result = fn();
        this.raw.exec("COMMIT");
        return result;
      } catch (err) {
        if (this.raw.isTransaction) this.raw.exec("ROLLBACK");
        throw err;
      } finally {
        this.depth--;
      }
    };
    return Object.assign(() => run("BEGIN"), { immediate: () => run("BEGIN IMMEDIATE") });
  }
}

// One database holds every hire company. Each row of products, delivery areas, bookings and
// messages belongs to one business, and every query filters by business_id.
const SCHEMA = `
CREATE TABLE IF NOT EXISTS businesses (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  business_name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  admin_password_hash TEXT NOT NULL,
  stripe_account_id TEXT,
  custom_domain TEXT,
  session_version INTEGER NOT NULL DEFAULT 1,
  vat_registered INTEGER NOT NULL DEFAULT 0,
  vat_rate_percent INTEGER NOT NULL DEFAULT 20,
  deposit_percent INTEGER NOT NULL DEFAULT 25,
  deposit_min_pence INTEGER NOT NULL DEFAULT 2500,
  balance_due_days_before INTEGER NOT NULL DEFAULT 7,
  hold_minutes INTEGER NOT NULL DEFAULT 30,
  max_wind_mph INTEGER NOT NULL DEFAULT 24,
  weather_policy TEXT NOT NULL DEFAULT 'full_refund',
  cancellation_free_days INTEGER NOT NULL DEFAULT 14,
  cancellation_fee_percent INTEGER NOT NULL DEFAULT 50,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses(id),
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_pence INTEGER NOT NULL CHECK (price_pence >= 0),
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  size_text TEXT NOT NULL DEFAULT '',
  suitable_for TEXT NOT NULL DEFAULT '',
  indoor_ok INTEGER NOT NULL DEFAULT 0,
  pipa_tag TEXT NOT NULL DEFAULT '',
  pipa_expiry TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  UNIQUE (business_id, slug)
);

CREATE TABLE IF NOT EXISTS delivery_zones (
  id INTEGER PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses(id),
  name TEXT NOT NULL,
  outward_codes TEXT NOT NULL,
  charge_pence INTEGER NOT NULL DEFAULT 0 CHECK (charge_pence >= 0),
  min_order_pence INTEGER NOT NULL DEFAULT 0 CHECK (min_order_pence >= 0)
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses(id),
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
  reminder_sent_at TEXT,
  balance_attempted_on TEXT,
  bundle_id INTEGER,                        -- package deal chosen, if any
  discount_pence INTEGER NOT NULL DEFAULT 0, -- package saving; total = items - discount + delivery
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS bookings_product_date ON bookings(product_id, event_date, status);
CREATE INDEX IF NOT EXISTS bookings_business_date ON bookings(business_id, event_date);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses(id),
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
CREATE INDEX IF NOT EXISTS messages_business ON messages(business_id, id);

-- Photos and logos uploaded by hire companies.
CREATE TABLE IF NOT EXISTS images (
  id INTEGER PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses(id),
  mime TEXT NOT NULL,
  data BLOB NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Add-ons a customer can tick when booking (generator, safety mats, popcorn machine...).
-- quantity = how many the company owns (0 = no limit, e.g. party bags). One booking can take up to max_per_booking.
CREATE TABLE IF NOT EXISTS extras (
  id INTEGER PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses(id),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_pence INTEGER NOT NULL CHECK (price_pence >= 0),
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  max_per_booking INTEGER NOT NULL DEFAULT 1 CHECK (max_per_booking >= 1),
  active INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS extras_business ON extras(business_id);

-- Package deals: an inflatable plus some extras for a set saving.
CREATE TABLE IF NOT EXISTS bundles (
  id INTEGER PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  discount_pence INTEGER NOT NULL DEFAULT 0 CHECK (discount_pence >= 0),
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS bundle_extras (
  bundle_id INTEGER NOT NULL REFERENCES bundles(id) ON DELETE CASCADE,
  extra_id INTEGER NOT NULL REFERENCES extras(id),
  qty INTEGER NOT NULL DEFAULT 1 CHECK (qty >= 1),
  PRIMARY KEY (bundle_id, extra_id)
);

-- More inflatables on the same booking, beyond the main one in bookings.product_id.
-- qty is added later by migrate(); a row for the main product means extra copies of it.
CREATE TABLE IF NOT EXISTS booking_items (
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  name TEXT NOT NULL,
  unit_pence INTEGER NOT NULL,
  PRIMARY KEY (booking_id, product_id)
);
CREATE INDEX IF NOT EXISTS booking_items_product ON booking_items(product_id);

-- Extras on each booking, with the name and price at the time of booking.
CREATE TABLE IF NOT EXISTS booking_extras (
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  extra_id INTEGER NOT NULL REFERENCES extras(id),
  name TEXT NOT NULL,
  qty INTEGER NOT NULL CHECK (qty >= 1),
  unit_pence INTEGER NOT NULL,
  PRIMARY KEY (booking_id, extra_id)
);
CREATE INDEX IF NOT EXISTS booking_extras_extra ON booking_extras(extra_id);

-- Help chat between a hire company and the platform: the company, the AI assistant, or the platform owner.
CREATE TABLE IF NOT EXISTS support_messages (
  id INTEGER PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses(id),
  sender TEXT NOT NULL CHECK (sender IN ('company','ai','owner')),
  body TEXT NOT NULL,
  flagged INTEGER NOT NULL DEFAULT 0,      -- 1 = about a booking or money: the owner was alerted
  topic TEXT,
  summary TEXT,
  alert_status TEXT,                       -- sent / test / failed / none, for flagged messages
  resolved_at TEXT,                        -- set when the owner replies
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS support_business ON support_messages(business_id, id);

CREATE TABLE IF NOT EXISTS password_resets (
  id INTEGER PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses(id),
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
`;

/** Adds a business with the demo inflatables and South Yorkshire delivery areas. Returns its id. */
export function seedDemoBusiness(db: DB, slug: string, name: string, adminPassword: string): number {
  const id = Number(
    db
      .prepare(
        "INSERT INTO businesses (slug, business_name, phone, email, admin_password_hash, vat_registered) VALUES (?, ?, '0114 000 0000', 'bookings@example.com', ?, 1)",
      )
      .run(slug, name, hashPassword(adminPassword)).lastInsertRowid,
  );
  const product = db.prepare(
    `INSERT INTO products (business_id, slug, name, description, price_pence, quantity, size_text, suitable_for, indoor_ok, pipa_tag, pipa_expiry)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  product.run(id, "princess-castle", "Princess Castle", "Pink and purple castle with a covered roof.", 7500, 1, "12ft x 15ft", "Ages 3-10", 1, "DEMO-0001", "2027-06-30");
  product.run(id, "superhero-castle", "Superhero Castle", "Bright castle with a superhero theme and covered roof.", 7500, 2, "12ft x 15ft", "Ages 3-10", 1, "DEMO-0002", "2027-03-31");
  product.run(id, "assault-course", "30ft Assault Course", "Race your friends through tunnels, pop-ups and a slide.", 15000, 1, "30ft x 10ft", "Ages 5+ and adults", 0, "DEMO-0003", "2027-01-15");
  product.run(id, "toddler-soft-play", "Toddler Soft Play Set", "Soft play shapes and a small ball pond.", 6000, 3, "3m x 3m", "Ages 0-4", 1, "", null);
  db.prepare("UPDATE businesses SET tagline = ?, about_text = ? WHERE id = ?").run(
    "Bouncy castles and party inflatables, delivered across South Yorkshire",
    "Family-run and fully insured. Every inflatable is PIPA safety tested, cleaned after every hire, and set up by our own team.",
    id,
  );
  const extra = db.prepare("INSERT INTO extras (business_id, name, description, price_pence, quantity, max_per_booking) VALUES (?, ?, ?, ?, ?, ?)");
  const generator = extra.run(id, "Petrol generator", "For parties with no power socket within 25 metres.", 3500, 2, 1).lastInsertRowid;
  extra.run(id, "Safety crash mats", "Extra soft mats along the front.", 1000, 4, 1);
  const popcorn = extra.run(id, "Popcorn machine", "With enough kernels for 50 portions.", 3000, 1, 1).lastInsertRowid;
  const ballPit = extra.run(id, "Ball pit", "Square ball pit with 1,000 balls.", 2500, 2, 1).lastInsertRowid;
  extra.run(id, "Party bags", "Filled party bags, priced each.", 250, 0, 30);
  void generator;
  const princess = db.prepare("SELECT id FROM products WHERE business_id = ? AND slug = 'princess-castle'").get(id) as { id: number };
  const bundle = db
    .prepare("INSERT INTO bundles (business_id, product_id, name, description, discount_pence) VALUES (?, ?, ?, ?, ?)")
    .run(id, princess.id, "Princess party package", "Princess Castle with a ball pit and popcorn machine.", 1000).lastInsertRowid;
  const be = db.prepare("INSERT INTO bundle_extras (bundle_id, extra_id, qty) VALUES (?, ?, 1)");
  be.run(bundle, ballPit);
  be.run(bundle, popcorn);
  const zone = db.prepare("INSERT INTO delivery_zones (business_id, name, outward_codes, charge_pence, min_order_pence) VALUES (?, ?, ?, ?, ?)");
  zone.run(id, "Sheffield central", "S1,S2,S3,S4,S5,S6,S7,S8,S9,S10,S11,S12,S13,S14,S17", 0, 0);
  zone.run(id, "Rotherham and Maltby", "S60,S61,S62,S63,S65,S66", 1500, 7500);
  zone.run(id, "Barnsley and Doncaster", "S70,S71,S72,S73,S74,S75,DN1,DN2,DN3,DN4,DN5", 2500, 10000);
  return id;
}

// Columns added after the multi-company version, added to existing databases on start-up.
const ADDED_COLUMNS: [table: string, column: string, definition: string][] = [
  ["businesses", "custom_domain", "TEXT"],
  ["businesses", "session_version", "INTEGER NOT NULL DEFAULT 1"],
  ["bookings", "bundle_id", "INTEGER"],
  ["businesses", "theme", "TEXT NOT NULL DEFAULT 'splash'"],
  ["businesses", "brand_color", "TEXT"],
  ["businesses", "tagline", "TEXT NOT NULL DEFAULT ''"],
  ["businesses", "about_text", "TEXT NOT NULL DEFAULT ''"],
  ["businesses", "logo_image_id", "INTEGER"],
  ["products", "image_id", "INTEGER"],
  ["booking_items", "qty", "INTEGER NOT NULL DEFAULT 1"],
  ["bookings", "discount_pence", "INTEGER NOT NULL DEFAULT 0"],
];

function migrate(db: DB) {
  for (const [table, column, definition] of ADDED_COLUMNS) {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (cols.length && !cols.some((c) => c.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __hireDb: DB | undefined;
}

export function openDb(file: string, opts: { seedDemo?: boolean } = {}): DB {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DB(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");

  const oldPrototype = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'settings'").get();
  if (oldPrototype) {
    throw new Error(`${file} is from the single-company prototype. Delete it and restart to create a fresh database.`);
  }
  migrate(db); // old databases: add new columns before the schema's indexes use them
  db.exec(SCHEMA);
  migrate(db); // new databases: tables were just created from SCHEMA, add the later columns
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS businesses_custom_domain ON businesses(custom_domain)");

  const empty = !db.prepare("SELECT 1 FROM businesses LIMIT 1").get();
  if (empty && opts.seedDemo !== false) {
    let password = process.env.ADMIN_PASSWORD;
    if (!password) {
      password = Math.random().toString(36).slice(2, 12);
      console.log(`Demo business created. Log in at /demo/admin with password: ${password}`);
    }
    seedDemoBusiness(db, "demo", "Demo Bouncy Castle Hire", password);
  }
  return db;
}

export function getDb(): DB {
  if (!globalThis.__hireDb) {
    const file = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "app.db");
    globalThis.__hireDb = openDb(file, { seedDemo: process.env.SEED_DEMO !== "false" });
  }
  return globalThis.__hireDb;
}
