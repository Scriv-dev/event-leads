import { notFound } from "next/navigation";
import { confirmAndNotify } from "@/lib/lifecycle";
import { getDb } from "@/lib/db";
import { formatGBP } from "@/lib/money";
import { getBookingByRef, getProduct, inflatableList, listBookingExtras, listBookingItems } from "@/lib/store";
import { extrasLine } from "@/lib/notify";
import { loadBusiness } from "@/lib/tenant";
import { readDepositSession, stripeEnabled } from "@/lib/stripe";

export default async function BookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ business: string; ref: string }>;
  searchParams: Promise<{ session_id?: string; cancelled?: string; balance?: string }>;
}) {
  const { business: businessSlug, ref } = await params;
  const settings = loadBusiness(businessSlug);
  const sp = await searchParams;
  const db = getDb();
  let booking = getBookingByRef(db, ref);
  if (!booking || booking.business_id !== settings.id) notFound();

  // Coming back from Stripe: confirm from Stripe's own record (the webhook does the same, whichever comes first).
  if (sp.session_id && stripeEnabled() && booking.status === "pending") {
    const d = await readDepositSession(sp.session_id, settings);
    if (d.paid && d.bookingRef === ref) {
      booking = (await confirmAndNotify(db, ref, {
        amountPence: d.amountPence,
        customerId: d.customerId,
        paymentMethodId: d.paymentMethodId,
        checkoutSessionId: sp.session_id,
      }))!;
    }
  }

  const product = getProduct(db, booking.product_id)!;
  const extras = listBookingExtras(db, booking.id);
  const items = listBookingItems(db, booking.id);
  const date = new Date(`${booking.event_date}T12:00:00`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const balance = booking.total_pence - booking.paid_pence;

  return (
    <div className="card" style={{ maxWidth: 640, margin: "1rem auto" }}>
      {booking.status === "confirmed" && <h1>You&apos;re booked in! 🎉</h1>}
      {booking.status === "pending" && (
        <>
          <h1>Payment not finished</h1>
          <p className="notice notice-warn">
            Your date is held for a short time while you pay. If the hold runs out, the date becomes available to others again.
          </p>
        </>
      )}
      {booking.status === "cancelled" && <h1>This booking was cancelled</h1>}

      {booking.payment_mode === "simulated" && (
        <p className="notice notice-warn">Test booking: Stripe isn&apos;t connected, so no money was actually taken.</p>
      )}

      <p>
        Booking reference <strong>{booking.ref}</strong>
      </p>
      <table className="table">
        <tbody>
          <tr><th scope="row">{items.length ? "Inflatables" : "Inflatable"}</th><td>{inflatableList(product.name, items).join(", ")}</td></tr>
          {extras.length > 0 && <tr><th scope="row">Extras</th><td>{extrasLine(extras)}</td></tr>}
          {booking.discount_pence > 0 && <tr><th scope="row">Package saving</th><td>{formatGBP(booking.discount_pence)}</td></tr>}
          <tr><th scope="row">Date</th><td>{date}</td></tr>
          <tr><th scope="row">Address</th><td>{booking.address_line}, {booking.postcode}</td></tr>
          <tr><th scope="row">Total</th><td>{formatGBP(booking.total_pence)}{booking.vat_pence ? ` (incl. ${formatGBP(booking.vat_pence)} VAT)` : ""}</td></tr>
          <tr><th scope="row">Paid</th><td>{formatGBP(booking.paid_pence)}</td></tr>
          <tr><th scope="row">Balance</th><td>{balance > 0 ? formatGBP(balance) : "Paid in full"}</td></tr>
        </tbody>
      </table>

      {booking.balance_payment_link && balance > 0 && (
        <p className="notice notice-warn">
          Your bank needs you to confirm the balance payment. <a href={booking.balance_payment_link}>Pay the balance securely</a>.
        </p>
      )}
      {booking.status === "confirmed" && balance > 0 && !booking.balance_payment_link && (
        <p>
          We&apos;ll take the balance from your card {settings.balance_due_days_before} days before the party. If the weather
          means we can&apos;t set up safely, we&apos;ll{" "}
          {settings.weather_policy === "full_refund" ? "refund you in full" : "give you the choice of a full refund or a free move to another date"}.
        </p>
      )}
      <p className="hint">
        Questions? Call {settings.phone} or email {settings.email}.
      </p>
    </div>
  );
}
