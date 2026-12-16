import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { balancePaidAndNotify, confirmAndNotify } from "@/lib/lifecycle";
import { getDb } from "@/lib/db";
import { getBookingByRef, getBusiness } from "@/lib/store";
import { readDepositSession, stripe, stripeEnabled } from "@/lib/stripe";

// Stripe calls this when a payment completes, so bookings confirm even if the customer closes the tab.
// Set it up in Stripe as a Connect webhook so it also receives events from hire companies' connected accounts.
export async function POST(req: Request) {
  if (!stripeEnabled() || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Stripe webhooks are not configured" }, { status: 400 });
  }
  const sig = req.headers.get("stripe-signature") ?? "";
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const s = event.data.object as Stripe.Checkout.Session;
    const ref = s.metadata?.booking_ref;
    const db = getDb();
    const booking = ref ? getBookingByRef(db, ref) : undefined;
    const business = booking ? getBusiness(db, booking.business_id) : undefined;
    // Only trust the event for the account the booking's hire company actually uses.
    const accountMatches = business && (business.stripe_account_id ?? null) === (event.account ?? null);
    if (ref && business && accountMatches && s.payment_status === "paid") {
      if (s.metadata?.kind === "balance") {
        await balancePaidAndNotify(db, ref);
      } else {
        const d = await readDepositSession(s.id, business);
        await confirmAndNotify(db, ref, { amountPence: d.amountPence, customerId: d.customerId, paymentMethodId: d.paymentMethodId, checkoutSessionId: s.id });
      }
    }
  }
  return NextResponse.json({ received: true });
}
