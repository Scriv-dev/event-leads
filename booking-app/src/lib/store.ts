import type { DB } from "./db";

export type Settings = {
  business_name: string;
  phone: string;
  email: string;
  vat_registered: number;
  vat_rate_percent: number;
  deposit_percent: number;
  deposit_min_pence: number;
  balance_due_days_before: number;
  hold_minutes: number;
  max_wind_mph: number;
  weather_policy: "full_refund" | "credit_or_refund" | "credit_only";
  cancellation_free_days: number;
  cancellation_fee_percent: number;
};

export type Product = {
  id: number;
  slug: string;
  name: string;
  description: string;
  price_pence: number;
  quantity: number;
  size_text: string;
  suitable_for: string;
  indoor_ok: number;
  pipa_tag: string;
  pipa_expiry: string | null;
  active: number;
};

export type Zone = {
  id: number;
  name: string;
  outward_codes: string;
  charge_pence: number;
  min_order_pence: number;
};

export type Booking = {
  id: number;
  ref: string;
  product_id: number;
  event_date: string;
  status: "pending" | "confirmed" | "cancelled";
  hold_expires_at: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  address_line: string;
  postcode: string;
  zone_id: number | null;
  surface: string;
  site_checks: string;
  signed_name: string;
  marketing_opt_in: number;
  items_pence: number;
  delivery_pence: number;
  total_pence: number;
  vat_pence: number;
  deposit_pence: number;
  paid_pence: number;
  payment_mode: "stripe" | "simulated";
  stripe_checkout_session_id: string | null;
  stripe_customer_id: string | null;
  stripe_payment_method_id: string | null;
  balance_payment_link: string | null;
  reminder_sent_at: string | null;
  balance_attempted_on: string | null;
  created_at: string;
};

export function getSettings(db: DB): Settings {
  return db.prepare("SELECT * FROM settings WHERE id = 1").get() as Settings;
}

export function listProducts(db: DB, opts: { includeInactive?: boolean } = {}): Product[] {
  const sql = opts.includeInactive
    ? "SELECT * FROM products ORDER BY name"
    : "SELECT * FROM products WHERE active = 1 ORDER BY name";
  return db.prepare(sql).all() as Product[];
}

export function getProductBySlug(db: DB, slug: string): Product | undefined {
  return db.prepare("SELECT * FROM products WHERE slug = ? AND active = 1").get(slug) as Product | undefined;
}

export function getProduct(db: DB, id: number): Product | undefined {
  return db.prepare("SELECT * FROM products WHERE id = ?").get(id) as Product | undefined;
}

export function listZones(db: DB): Zone[] {
  return db.prepare("SELECT * FROM delivery_zones ORDER BY id").all() as Zone[];
}

export function zoneCodes(zone: Zone): string[] {
  return zone.outward_codes
    .split(",")
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean);
}

/** Finds the delivery zone that covers an outward code (e.g. "S66"). */
export function findZoneForOutward(db: DB, outward: string): Zone | undefined {
  const code = outward.toUpperCase();
  return listZones(db).find((z) => zoneCodes(z).includes(code));
}

export function getBookingByRef(db: DB, ref: string): Booking | undefined {
  return db.prepare("SELECT * FROM bookings WHERE ref = ?").get(ref) as Booking | undefined;
}

export function listBookings(db: DB, fromDate?: string): (Booking & { product_name: string })[] {
  const where = fromDate ? "WHERE b.event_date >= ?" : "";
  const stmt = db.prepare(
    `SELECT b.*, p.name AS product_name FROM bookings b JOIN products p ON p.id = b.product_id ${where}
     ORDER BY b.event_date, b.created_at`,
  );
  return (fromDate ? stmt.all(fromDate) : stmt.all()) as (Booking & { product_name: string })[];
}
