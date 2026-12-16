// What happens at each step of a booking: confirm it, take the balance, remind the customer.
// Each step also sends the right emails and texts, exactly once.

import { addDaysISO, confirmBooking, recordBalancePaid, todayISO } from "./bookings";
import type { DB } from "./db";
import { sendAll, templates } from "./notify";
import { type Booking, getBookingByRef, getBusiness, getProduct, listBusinesses, listBookingExtras, listBookingItems } from "./store";
import { chargeBalance, stripeEnabled } from "./stripe";

function ctx(db: DB, booking: Booking) {
  return {
    booking,
    product: getProduct(db, booking.product_id)!,
    settings: getBusiness(db, booking.business_id)!,
    extras: listBookingExtras(db, booking.id),
    items: listBookingItems(db, booking.id),
  };
}

/** Confirms a booking once its deposit is paid, and sends the confirmation only the first time. */
export async function confirmAndNotify(
  db: DB,
  ref: string,
  payment: Parameters<typeof confirmBooking>[2],
): Promise<Booking | undefined> {
  const before = getBookingByRef(db, ref);
  const after = confirmBooking(db, ref, payment);
  if (after && before?.status !== "confirmed" && after.status === "confirmed") {
    await sendAll(db, after.business_id, ref, templates.confirmed(ctx(db, after)));
  }
  return after;
}

export async function balancePaidAndNotify(db: DB, ref: string): Promise<void> {
  const before = getBookingByRef(db, ref);
  if (!before || before.paid_pence >= before.total_pence) return;
  recordBalancePaid(db, ref);
  await sendAll(db, before.business_id, ref, templates.balancePaid(ctx(db, getBookingByRef(db, ref)!)));
}

export type BalanceOutcome = "paid" | "needs_customer" | "failed" | "nothing_due";

/** Takes the balance from the saved card. In test mode (no Stripe) it is marked paid without moving money. */
export async function takeBalance(db: DB, ref: string): Promise<BalanceOutcome> {
  const b = getBookingByRef(db, ref);
  if (!b || b.status !== "confirmed") return "failed";
  if (b.paid_pence >= b.total_pence) return "nothing_due";
  db.prepare("UPDATE bookings SET balance_attempted_on = ? WHERE ref = ?").run(todayISO(), ref);

  if (!stripeEnabled() || b.payment_mode === "simulated") {
    await balancePaidAndNotify(db, ref);
    return "paid";
  }
  const r = await chargeBalance(b, getProduct(db, b.product_id)!, getBusiness(db, b.business_id)!);
  if (r.status === "paid") {
    await balancePaidAndNotify(db, ref);
    return "paid";
  }
  if (r.status === "needs_customer") {
    const already = b.balance_payment_link;
    db.prepare("UPDATE bookings SET balance_payment_link = ? WHERE ref = ?").run(r.link, ref);
    if (!already) await sendAll(db, b.business_id, ref, templates.balanceNeedsCustomer(ctx(db, getBookingByRef(db, ref)!), r.link));
    return "needs_customer";
  }
  console.error(`Balance charge failed for ${ref}: ${r.message}`);
  return "failed";
}

export const REMINDER_DAYS_BEFORE = 2;

export type DailyReport = { balances: Record<string, BalanceOutcome>; reminders: string[] };

/**
 * Run once a day (see /api/cron/daily) for every hire company. Takes balances that are due and sends party
 * reminders. Safe to run more than once a day: each booking is charged at most once a day and reminded once.
 */
export async function runDaily(db: DB, now = new Date()): Promise<DailyReport> {
  const report: DailyReport = { balances: {}, reminders: [] };
  for (const business of listBusinesses(db)) {
    try {
      const r = await runDailyFor(db, business.id, now);
      Object.assign(report.balances, r.balances);
      report.reminders.push(...r.reminders);
    } catch (err) {
      console.error(`Daily job failed for ${business.slug}`, err); // one company's problem mustn't stop the rest
    }
  }
  return report;
}

async function runDailyFor(db: DB, businessId: number, now: Date): Promise<DailyReport> {
  const today = todayISO(now);
  const s = getBusiness(db, businessId)!;
  const report: DailyReport = { balances: {}, reminders: [] };

  const due = db
    .prepare(
      `SELECT ref FROM bookings WHERE business_id = ? AND status = 'confirmed' AND paid_pence < total_pence
         AND event_date > ? AND event_date <= ? AND (balance_attempted_on IS NULL OR balance_attempted_on < ?)`,
    )
    .all(businessId, today, addDaysISO(today, s.balance_due_days_before), today) as { ref: string }[];
  for (const { ref } of due) report.balances[ref] = await takeBalance(db, ref);

  const remind = db
    .prepare(
      `SELECT ref FROM bookings WHERE business_id = ? AND status = 'confirmed' AND reminder_sent_at IS NULL
         AND event_date > ? AND event_date <= ?`,
    )
    .all(businessId, today, addDaysISO(today, REMINDER_DAYS_BEFORE)) as { ref: string }[];
  for (const { ref } of remind) {
    db.prepare("UPDATE bookings SET reminder_sent_at = ? WHERE ref = ?").run(now.toISOString(), ref);
    await sendAll(db, businessId, ref, templates.reminder(ctx(db, getBookingByRef(db, ref)!)));
    report.reminders.push(ref);
  }
  return report;
}
