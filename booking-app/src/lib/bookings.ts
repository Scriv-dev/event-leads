import crypto from "node:crypto";
import type { DB } from "./db";
import { parsePostcode } from "./postcode";
import { quote } from "./pricing";
import {
  type Booking,
  type Product,
  findZoneForOutward,
  getBusiness,
  getProduct,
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
  const row = db
    .prepare(
      `SELECT COUNT(*) AS n FROM bookings
       WHERE product_id = ? AND event_date = ?
         AND (status = 'confirmed' OR (status = 'pending' AND hold_expires_at > ?))`,
    )
    .get(productId, date, now.toISOString()) as { n: number };
  return row.n;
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

  const settings = getBusiness(db, businessId)!;
  const zone = findZoneForOutward(db, businessId, pc.outward);
  const q = quote(product, zone, settings);
  if (!q.ok) {
    return {
      ok: false,
      field: "postcode",
      error:
        q.reason === "no_zone"
          ? `Sorry, we don't deliver to ${pc.outward} yet. Call ${settings.phone} and we'll see what we can do.`
          : `There's a minimum order for your area.`,
    };
  }

  const holdExpires = new Date(now.getTime() + settings.hold_minutes * 60_000).toISOString();

  const tx = db.transaction((): CreateResult => {
    if (bookedCount(db, product.id, input.date, now) >= product.quantity) {
      return { ok: false, error: "Sorry, that date has just been booked. Please choose another.", field: "date" };
    }
    const ref = newRef();
    db.prepare(
      `INSERT INTO bookings (business_id, ref, product_id, event_date, status, hold_expires_at, customer_name, customer_email,
        customer_phone, address_line, postcode, zone_id, surface, site_checks, signed_name, marketing_opt_in,
        items_pence, delivery_pence, total_pence, vat_pence, deposit_pence, paid_pence, payment_mode)
       VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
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
    );
    return { ok: true, booking: db.prepare("SELECT * FROM bookings WHERE ref = ?").get(ref) as Booking };
  });

  return tx.immediate();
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
