import type { DB } from "./db";

/** A hire company and its settings. */
export type Business = {
  id: number;
  slug: string;
  business_name: string;
  phone: string;
  email: string;
  admin_password_hash: string;
  stripe_account_id: string | null;
  custom_domain: string | null;
  session_version: number;
  theme: string;
  brand_color: string | null;
  tagline: string;
  about_text: string;
  logo_image_id: number | null;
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
  created_at: string;
};

/** Kept as a name for the parts of the code that only need a business's settings. */
export type Settings = Business;

export type Product = {
  id: number;
  business_id: number;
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
  image_id: number | null;
};

export type Zone = {
  id: number;
  business_id: number;
  name: string;
  outward_codes: string;
  charge_pence: number;
  min_order_pence: number;
};

export type Booking = {
  id: number;
  business_id: number;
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
  discount_pence: number;
  bundle_id: number | null;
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

export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
/** Addresses the platform itself uses, so no hire company can take them. */
export const RESERVED_SLUGS = new Set(["api", "platform", "admin", "_next", "static", "www", "app", "login", "terms"]);

export function getBusinessBySlug(db: DB, slug: string): Business | undefined {
  return db.prepare("SELECT * FROM businesses WHERE slug = ?").get(slug) as Business | undefined;
}

export function getBusinessByDomain(db: DB, domain: string): Business | undefined {
  return db.prepare("SELECT * FROM businesses WHERE custom_domain = ?").get(domain.toLowerCase()) as Business | undefined;
}

export function getBusiness(db: DB, id: number): Business | undefined {
  return db.prepare("SELECT * FROM businesses WHERE id = ?").get(id) as Business | undefined;
}

export function listBusinesses(db: DB): Business[] {
  return db.prepare("SELECT * FROM businesses ORDER BY business_name").all() as Business[];
}

export function listProducts(db: DB, businessId: number, opts: { includeInactive?: boolean } = {}): Product[] {
  const sql = opts.includeInactive
    ? "SELECT * FROM products WHERE business_id = ? ORDER BY name"
    : "SELECT * FROM products WHERE business_id = ? AND active = 1 ORDER BY name";
  return db.prepare(sql).all(businessId) as Product[];
}

export function getProductBySlug(db: DB, businessId: number, slug: string): Product | undefined {
  return db
    .prepare("SELECT * FROM products WHERE business_id = ? AND slug = ? AND active = 1")
    .get(businessId, slug) as Product | undefined;
}

export function getProduct(db: DB, id: number): Product | undefined {
  return db.prepare("SELECT * FROM products WHERE id = ?").get(id) as Product | undefined;
}

export function listZones(db: DB, businessId: number): Zone[] {
  return db.prepare("SELECT * FROM delivery_zones WHERE business_id = ? ORDER BY id").all(businessId) as Zone[];
}

export function zoneCodes(zone: Zone): string[] {
  return zone.outward_codes
    .split(",")
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean);
}

/** Finds the business's delivery zone that covers an outward code (e.g. "S66"). */
export function findZoneForOutward(db: DB, businessId: number, outward: string): Zone | undefined {
  const code = outward.toUpperCase();
  return listZones(db, businessId).find((z) => zoneCodes(z).includes(code));
}

export function getBookingByRef(db: DB, ref: string): Booking | undefined {
  return db.prepare("SELECT * FROM bookings WHERE ref = ?").get(ref) as Booking | undefined;
}

export function listBookings(db: DB, businessId: number, fromDate: string): (Booking & { product_name: string; extras_text: string | null })[] {
  const rows = db
    .prepare(
      `SELECT b.*, p.name AS product_name,
         (SELECT GROUP_CONCAT(CASE WHEN be.qty > 1 THEN be.qty || ' × ' || be.name ELSE be.name END, ', ')
            FROM booking_extras be WHERE be.booking_id = b.id) AS extras_text
       FROM bookings b JOIN products p ON p.id = b.product_id
       WHERE b.business_id = ? AND b.event_date >= ? ORDER BY b.event_date, b.created_at`,
    )
    .all(businessId, fromDate) as (Booking & { product_name: string; extras_text: string | null })[];
  const items = db.prepare("SELECT name, qty FROM booking_items WHERE booking_id = ?");
  return rows.map((r) => ({ ...r, product_name: inflatableList(r.product_name, items.all(r.id) as { name: string; qty: number }[]).join(" + ") }));
}

export type Extra = {
  id: number;
  business_id: number;
  name: string;
  description: string;
  price_pence: number;
  quantity: number;
  max_per_booking: number;
  active: number;
};
export type Bundle = {
  id: number;
  business_id: number;
  product_id: number;
  name: string;
  description: string;
  discount_pence: number;
  active: number;
  extras: { extra_id: number; qty: number }[];
};
export type BookingExtra = { booking_id: number; extra_id: number; name: string; qty: number; unit_pence: number };

export function listExtras(db: DB, businessId: number, opts: { includeInactive?: boolean } = {}): Extra[] {
  return db
    .prepare(`SELECT * FROM extras WHERE business_id = ? ${opts.includeInactive ? "" : "AND active = 1"} ORDER BY name`)
    .all(businessId) as Extra[];
}

export function listBundles(db: DB, businessId: number, opts: { productId?: number; includeInactive?: boolean } = {}): Bundle[] {
  const rows = db
    .prepare(
      `SELECT * FROM bundles WHERE business_id = ? ${opts.includeInactive ? "" : "AND active = 1"}
       ${opts.productId ? "AND product_id = ?" : ""} ORDER BY name`,
    )
    .all(...(opts.productId ? [businessId, opts.productId] : [businessId])) as Omit<Bundle, "extras">[];
  const items = db.prepare("SELECT extra_id, qty FROM bundle_extras WHERE bundle_id = ? ORDER BY extra_id");
  return rows.map((r) => ({ ...r, extras: items.all(r.id) as Bundle["extras"] }));
}

export function listBookingExtras(db: DB, bookingId: number): BookingExtra[] {
  return db.prepare("SELECT * FROM booking_extras WHERE booking_id = ? ORDER BY name").all(bookingId) as BookingExtra[];
}

export type BookingItem = { booking_id: number; product_id: number; name: string; unit_pence: number; qty: number };

/** "Princess Castle and 2 × Superhero Castle": the main inflatable plus any added ones, with copies counted together. */
export function inflatableList(mainName: string, items: { name: string; qty: number }[]): string[] {
  const counts = new Map<string, number>([[mainName, 1]]);
  for (const i of items) counts.set(i.name, (counts.get(i.name) ?? 0) + i.qty);
  return [...counts].map(([name, n]) => (n > 1 ? `${n} × ${name}` : name));
}

/** The extra inflatables on a booking (not the main one). */
export function listBookingItems(db: DB, bookingId: number): BookingItem[] {
  return db.prepare("SELECT * FROM booking_items WHERE booking_id = ? ORDER BY name").all(bookingId) as BookingItem[];
}
