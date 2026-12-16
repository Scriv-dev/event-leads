import crypto from "node:crypto";
import type { DB } from "./db";
import { formatGBP } from "./money";
import { parsePostcode } from "./postcode";
import { quote } from "./pricing";
import {
  type Booking,
  type Extra,
  type Product,
  findZoneForOutward,
  getBusiness,
  getProduct,
  listBundles,
  listExtras,
  listProducts,
} from "./store";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function todayISO(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function addDaysISO(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export type DateProblem = "invalid" | "past" | "too_far";

/** Bookings open from tomorrow up to two years ahead. Returns a reason when a date can't be booked. */
export function checkDate(date: string, now = new Date()): DateProblem | null {
  if (!DATE_RE.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) return "invalid";
  if (addDaysISO(date, 0) !== date) return "invalid"; // e.g. 2027-02-30
  const today = todayISO(now);
  if (date <= today) return "past";
  if (date > addDaysISO(today, 730)) return "too_far";
  return null;
}

export const DATE_PROBLEM_TEXT: Record<DateProblem, string> = {
  invalid: "That isn't a valid date.",
  past: "Please choose a date from tomorrow onwards.",
  too_far: "We take bookings up to two years ahead.",
};

/** True when the inflatable's safety test will have run out by the event date. */
export function safetyTestExpired(product: Product, date: string): boolean {
  return Boolean(product.pipa_tag) && (!product.pipa_expiry || product.pipa_expiry < date);
}

/** How many of a product are taken on a date: confirmed bookings plus unexpired holds. */
export function bookedCount(db: DB, productId: number, date: string, now = new Date()): number {
  // Counts the inflatable as the main item of a booking (1) plus however many were added to any booking.
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(
         (CASE WHEN b.product_id = ? THEN 1 ELSE 0 END)
         + COALESCE((SELECT SUM(bi.qty) FROM booking_items bi WHERE bi.booking_id = b.id AND bi.product_id = ?), 0)
       ), 0) AS n FROM bookings b
       WHERE b.event_date = ? AND (b.status = 'confirmed' OR (b.status = 'pending' AND b.hold_expires_at > ?))`,
    )
    .get(productId, productId, date, now.toISOString()) as { n: number };
  return row.n;
}

/** How many of an extra are taken on a date, across confirmed bookings and unexpired holds. */
export function extraBookedQty(db: DB, extraId: number, date: string, now = new Date()): number {
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(be.qty), 0) AS n FROM booking_extras be JOIN bookings b ON b.id = be.booking_id
       WHERE be.extra_id = ? AND b.event_date = ?
         AND (b.status = 'confirmed' OR (b.status = 'pending' AND b.hold_expires_at > ?))`,
    )
    .get(extraId, date, now.toISOString()) as { n: number };
  return row.n;
}

/** How many of each of the company's inflatables are still free on a date (0 if its safety test will have run out). */
export function productsLeft(db: DB, businessId: number, date: string, now = new Date()): Record<number, number> {
  const out: Record<number, number> = {};
  for (const p of listProducts(db, businessId)) {
    out[p.id] = safetyTestExpired(p, date) ? 0 : Math.max(0, p.quantity - bookedCount(db, p.id, date, now));
  }
  return out;
}

/** Which of the company's inflatables can still be booked on a date. */
export function productsFree(db: DB, businessId: number, date: string, now = new Date()): Record<number, boolean> {
  return Object.fromEntries(Object.entries(productsLeft(db, businessId, date, now)).map(([id, n]) => [id, n > 0]));
}

/** How many of each extra are left on a date (null = no limit). */
export function extrasLeft(db: DB, businessId: number, date: string, now = new Date()): Record<number, number | null> {
  const out: Record<number, number | null> = {};
  for (const e of listExtras(db, businessId)) {
    out[e.id] = e.quantity === 0 ? null : Math.max(0, e.quantity - extraBookedQty(db, e.id, date, now));
  }
  return out;
}

export type DayAvailability = { date: string; available: boolean; reason?: "booked" | "unbookable" | "safety" };

/** Availability for every day in a month ("2027-05"), so the calendar can grey out taken dates up front. */
export function monthAvailability(db: DB, product: Product, month: string, now = new Date()): DayAvailability[] {
  const [y, m] = month.split("-").map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const out: DayAvailability[] = [];
  for (let d = 1; d <= days; d++) {
    const date = `${month}-${String(d).padStart(2, "0")}`;
    if (checkDate(date, now)) out.push({ date, available: false, reason: "unbookable" });
    else if (safetyTestExpired(product, date)) out.push({ date, available: false, reason: "safety" });
    else if (bookedCount(db, product.id, date, now) >= product.quantity) out.push({ date, available: false, reason: "booked" });
    else out.push({ date, available: true });
  }
  return out;
}

export type BookingInput = {
  productId: number;
  date: string;
  name: string;
  email: string;
  phone: string;
  addressLine: string;
  postcode: string;
  surface: string;
  siteChecks: { spaceConfirmed: boolean; powerWithin25m: boolean; flatGround: boolean };
  agreedTerms: boolean;
  signedName: string;
  marketingOptIn: boolean;
  extras?: { extraId: number; qty: number }[];
  bundleId?: number | null;
  /** More inflatables on the same booking, besides one of productId. Each id counts once; repeat it for more. */
  moreProductIds?: number[];
  /** The same, with a number of each. productId may appear here for extra copies of the main inflatable. */
  moreItems?: { productId: number; qty: number }[];
};

export const SURFACES = ["grass", "hard_standing", "indoor"] as const;

export type CreateResult =
  | { ok: true; booking: Booking }
  | { ok: false; error: string; field?: string };

function newRef(): string {
  return crypto.randomBytes(4).toString("hex").toUpperCase();
}

function validate(input: BookingInput): { error: string; field: string } | null {
  if (!input.name.trim()) return { error: "Please enter your name.", field: "name" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) return { error: "Please enter a valid email address.", field: "email" };
  if (input.phone.replace(/\D/g, "").length < 10) return { error: "Please enter a phone number we can reach you on.", field: "phone" };
  if (!input.addressLine.trim()) return { error: "Please enter the party address.", field: "addressLine" };
  if (!(SURFACES as readonly string[]).includes(input.surface)) return { error: "Please choose where it will go.", field: "surface" };
  if (!input.siteChecks.spaceConfirmed) return { error: "Please confirm there's enough space.", field: "spaceConfirmed" };
  if (!input.siteChecks.powerWithin25m) return { error: "Please confirm there's a power socket within 25 metres.", field: "powerWithin25m" };
  if (!input.agreedTerms) return { error: "Please read and agree to the hire terms.", field: "agreedTerms" };
  if (input.signedName.trim().toLowerCase() !== input.name.trim().toLowerCase())
    return { error: "Type your full name exactly as above to sign the hire agreement.", field: "signedName" };
  return null;
}

/**
 * Creates a booking as a short hold. The availability check and the insert run in one
 * IMMEDIATE transaction, so two people can never both get the last one on the same date.
 */
export function createBooking(
  db: DB,
  businessId: number,
  input: BookingInput,
  paymentMode: "stripe" | "simulated",
  now = new Date(),
): CreateResult {
  const product = getProduct(db, input.productId);
  if (!product || !product.active || product.business_id !== businessId) {
    return { ok: false, error: "That item isn't available to book." };
  }

  const dateProblem = checkDate(input.date, now);
  if (dateProblem) return { ok: false, error: DATE_PROBLEM_TEXT[dateProblem], field: "date" };
  if (safetyTestExpired(product, input.date))
    return { ok: false, error: "This item isn't available on that date. Please choose another.", field: "date" };

  const pc = parsePostcode(input.postcode);
  if (!pc || pc.inward === null) return { ok: false, error: "Please enter the full postcode, like S66 8AB.", field: "postcode" };

  const invalid = validate(input);
  if (invalid) return { ok: false, ...invalid };

  const chosen = resolveExtras(db, businessId, product.id, input);
  if ("error" in chosen) return { ok: false, error: chosen.error, field: "extras" };

  const wanted = new Map<number, number>();
  for (const id of input.moreProductIds ?? []) wanted.set(id, (wanted.get(id) ?? 0) + 1);
  for (const item of input.moreItems ?? []) {
    const n = Math.floor(Number(item.qty));
    if (Number.isFinite(n) && n > 0) wanted.set(item.productId, (wanted.get(item.productId) ?? 0) + n);
  }
  const more: { product: Product; qty: number }[] = [];
  for (const [id, qty] of wanted) {
    const p = id === product.id ? product : getProduct(db, id);
    if (!p || !p.active || p.business_id !== businessId) return { ok: false, error: "One of the inflatables you added isn't available to book.", field: "more" };
    if (safetyTestExpired(p, input.date)) return { ok: false, error: `Sorry, the ${p.name} isn't available on that date.`, field: "more" };
    if (input.surface === "indoor" && !p.indoor_ok) return { ok: false, error: `The ${p.name} can't be used indoors.`, field: "more" };
    const total = qty + (p.id === product.id ? 1 : 0);
    if (total > p.quantity) {
      return { ok: false, error: `We have ${p.quantity === 1 ? "only one" : `${p.quantity}`} ${p.name}${p.quantity === 1 ? "" : "s"}, so you can book up to ${p.quantity}.`, field: "more" };
    }
    more.push({ product: p, qty });
  }

  const settings = getBusiness(db, businessId)!;
  const zone = findZoneForOutward(db, businessId, pc.outward);
  const q = quote(product, zone, settings, {
    extras: [
      ...more.map((m) => ({ unitPence: m.product.price_pence, qty: m.qty })),
      ...chosen.lines.map((l) => ({ unitPence: l.extra.price_pence, qty: l.qty })),
    ],
    discountPence: chosen.discountPence,
  });
  if (!q.ok) {
    return {
      ok: false,
      field: "postcode",
      error:
        q.reason === "no_zone"
          ? `Sorry, we don't deliver to ${pc.outward} yet. Call ${settings.phone} and we'll see what we can do.`
          : `There's a minimum order of ${formatGBP(q.minOrderPence ?? 0)} for your area. Add an extra or choose a bigger inflatable.`,
    };
  }

  const holdExpires = new Date(now.getTime() + settings.hold_minutes * 60_000).toISOString();

  const tx = db.transaction((): CreateResult => {
    if (bookedCount(db, product.id, input.date, now) >= product.quantity) {
      return { ok: false, error: "Sorry, that date has just been booked. Please choose another.", field: "date" };
    }
    for (const { product: p, qty } of more) {
      const mine = qty + (p.id === product.id ? 1 : 0);
      if (bookedCount(db, p.id, input.date, now) + mine > p.quantity) {
        return { ok: false, error: `Sorry, there aren't enough of the ${p.name} left on that date. Please book fewer.`, field: "more" };
      }
    }
    for (const l of chosen.lines) {
      if (l.extra.quantity > 0 && extraBookedQty(db, l.extra.id, input.date, now) + l.qty > l.extra.quantity) {
        return { ok: false, error: `Sorry, the ${l.extra.name.toLowerCase()} is fully booked on that date. Please untick it or choose another date.`, field: "extras" };
      }
    }
    const ref = newRef();
    db.prepare(
      `INSERT INTO bookings (business_id, ref, product_id, event_date, status, hold_expires_at, customer_name, customer_email,
        customer_phone, address_line, postcode, zone_id, surface, site_checks, signed_name, marketing_opt_in,
        items_pence, delivery_pence, total_pence, vat_pence, deposit_pence, paid_pence, payment_mode, bundle_id, discount_pence)
       VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
    ).run(
      businessId,
      ref,
      product.id,
      input.date,
      holdExpires,
      input.name.trim(),
      input.email.trim(),
      input.phone.trim(),
      input.addressLine.trim(),
      pc.full,
      zone!.id,
      input.surface,
      JSON.stringify(input.siteChecks),
      input.signedName.trim(),
      input.marketingOptIn ? 1 : 0,
      q.itemsPence,
      q.deliveryPence,
      q.totalPence,
      q.vatPence,
      q.depositPence,
      paymentMode,
      chosen.bundleId,
      q.discountPence,
    );
    const booking = db.prepare("SELECT * FROM bookings WHERE ref = ?").get(ref) as Booking;
    const addExtra = db.prepare("INSERT INTO booking_extras (booking_id, extra_id, name, qty, unit_pence) VALUES (?, ?, ?, ?, ?)");
    for (const l of chosen.lines) addExtra.run(booking.id, l.extra.id, l.extra.name, l.qty, l.extra.price_pence);
    const addItem = db.prepare("INSERT INTO booking_items (booking_id, product_id, name, unit_pence, qty) VALUES (?, ?, ?, ?, ?)");
    for (const m of more) addItem.run(booking.id, m.product.id, m.product.name, m.product.price_pence, m.qty);
    return { ok: true, booking };
  });

  return tx.immediate();
}

type ChosenExtras = { lines: { extra: Extra; qty: number }[]; discountPence: number; bundleId: number | null } | { error: string };

/** Checks the extras and package a customer picked belong to this company and this inflatable. */
function resolveExtras(db: DB, businessId: number, productId: number, input: BookingInput): ChosenExtras {
  const available = new Map(listExtras(db, businessId).map((e) => [e.id, e]));
  const qty = new Map<number, number>();
  for (const pick of input.extras ?? []) {
    const n = Math.floor(Number(pick.qty));
    if (!Number.isFinite(n) || n <= 0) continue;
    if (!available.has(pick.extraId)) return { error: "One of the extras you picked isn't available any more. Please check them again." };
    qty.set(pick.extraId, (qty.get(pick.extraId) ?? 0) + n);
  }
  let discountPence = 0;
  let bundleId: number | null = null;
  if (input.bundleId) {
    const bundle = listBundles(db, businessId, { productId }).find((x) => x.id === input.bundleId);
    if (!bundle || bundle.extras.some((i) => !available.has(i.extra_id))) {
      return { error: "That package isn't available any more. Please choose again." };
    }
    for (const i of bundle.extras) qty.set(i.extra_id, Math.max(qty.get(i.extra_id) ?? 0, i.qty));
    discountPence = bundle.discount_pence;
    bundleId = bundle.id;
  }
  const lines: { extra: Extra; qty: number }[] = [];
  for (const [id, n] of qty) {
    const extra = available.get(id)!;
    if (n > extra.max_per_booking) return { error: `You can have up to ${extra.max_per_booking} × ${extra.name} on one booking.` };
    lines.push({ extra, qty: n });
  }
  return { lines, discountPence, bundleId };
}

/** Marks the deposit as paid and confirms the booking. Safe to call more than once. */
export function confirmBooking(
  db: DB,
  ref: string,
  payment: { amountPence: number; customerId?: string | null; paymentMethodId?: string | null; checkoutSessionId?: string | null },
): Booking | undefined {
  db.prepare(
    `UPDATE bookings SET status = 'confirmed', hold_expires_at = NULL,
       paid_pence = MAX(paid_pence, ?),
       stripe_customer_id = COALESCE(?, stripe_customer_id),
       stripe_payment_method_id = COALESCE(?, stripe_payment_method_id),
       stripe_checkout_session_id = COALESCE(?, stripe_checkout_session_id)
     WHERE ref = ? AND status != 'cancelled'`,
  ).run(payment.amountPence, payment.customerId ?? null, payment.paymentMethodId ?? null, payment.checkoutSessionId ?? null, ref);
  return db.prepare("SELECT * FROM bookings WHERE ref = ?").get(ref) as Booking | undefined;
}

export function recordBalancePaid(db: DB, ref: string): void {
  db.prepare("UPDATE bookings SET paid_pence = total_pence, balance_payment_link = NULL WHERE ref = ?").run(ref);
}

export function cancelBooking(db: DB, ref: string): void {
  db.prepare("UPDATE bookings SET status = 'cancelled', hold_expires_at = NULL WHERE ref = ?").run(ref);
}
