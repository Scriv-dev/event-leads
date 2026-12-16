// Stripe payments: take the deposit and save the card, then charge the balance later without the customer
// present. If the bank asks the customer to confirm, they get a payment link instead.
// With no STRIPE_SECRET_KEY set, the app runs in "simulated" mode and never pretends money moved.
//
// Each hire company has its own Stripe account connected to the platform (Stripe Connect). Payments are made
// as "direct charges" on that account, so the money goes straight to the hire company, not to the platform.
// A business with no connected account yet uses the platform's own account (fine for testing only).

import Stripe from "stripe";
import type { Booking, Business, Product } from "./store";

function on(business: Pick<Business, "stripe_account_id">): Stripe.RequestOptions | undefined {
  return business.stripe_account_id ? { stripeAccount: business.stripe_account_id } : undefined;
}

export function stripeEnabled(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

let client: Stripe | null = null;
export function stripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}

export function appUrl(): string {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** Checkout page for the deposit. The card is saved for the balance (off-session, with the customer's agreement). */
export async function createDepositCheckout(booking: Booking, product: Product, business: Business): Promise<string> {
  const holdMinutes = business.hold_minutes;
  const base = `${appUrl()}/${business.slug}/booking/${booking.ref}`;
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    customer_creation: "always",
    customer_email: booking.customer_email,
    client_reference_id: booking.ref,
    metadata: { booking_ref: booking.ref, kind: "deposit" },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "gbp",
          unit_amount: booking.deposit_pence,
          product_data: { name: `Deposit: ${product.name} on ${booking.event_date}` },
        },
      },
    ],
    payment_intent_data: {
      setup_future_usage: "off_session",
      metadata: { booking_ref: booking.ref, kind: "deposit" },
    },
    custom_text: {
      submit: {
        message:
          "We'll save your card and take the remaining balance automatically before your party, as set out in the hire agreement.",
      },
    },
    expires_at: Math.floor(Date.now() / 1000) + Math.max(30, holdMinutes) * 60,
    success_url: `${base}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}?cancelled=1`,
  }, on(business));
  return session.url!;
}

export type DepositResult = { paid: boolean; amountPence: number; customerId: string | null; paymentMethodId: string | null };

export async function readDepositSession(
  sessionId: string,
  business: Pick<Business, "stripe_account_id">,
): Promise<DepositResult & { bookingRef: string | null }> {
  const s = await stripe().checkout.sessions.retrieve(sessionId, { expand: ["payment_intent"] }, on(business));
  const pi = s.payment_intent as Stripe.PaymentIntent | null;
  return {
    bookingRef: s.metadata?.booking_ref ?? s.client_reference_id ?? null,
    paid: s.payment_status === "paid",
    amountPence: s.amount_total ?? 0,
    customerId: typeof s.customer === "string" ? s.customer : s.customer?.id ?? null,
    paymentMethodId: pi ? (typeof pi.payment_method === "string" ? pi.payment_method : pi.payment_method?.id ?? null) : null,
  };
}

export type BalanceResult = { status: "paid" } | { status: "needs_customer"; link: string } | { status: "failed"; message: string };

/** Charges the remaining balance on the saved card. */
export async function chargeBalance(booking: Booking, product: Product, business: Business): Promise<BalanceResult> {
  const amount = booking.total_pence - booking.paid_pence;
  if (amount <= 0) return { status: "paid" };
  if (!booking.stripe_customer_id || !booking.stripe_payment_method_id) {
    return { status: "failed", message: "No saved card for this booking." };
  }
  try {
    const pi = await stripe().paymentIntents.create({
      amount,
      currency: "gbp",
      customer: booking.stripe_customer_id,
      payment_method: booking.stripe_payment_method_id,
      off_session: true,
      confirm: true,
      metadata: { booking_ref: booking.ref, kind: "balance" },
    }, on(business));
    if (pi.status === "succeeded") return { status: "paid" };
  } catch (err) {
    const e = err as Stripe.errors.StripeError;
    if (e.code !== "authentication_required" && e.type !== "StripeCardError") {
      return { status: "failed", message: e.message };
    }
  }
  // The bank wants the customer to confirm, or the card was declined: send them a one-off payment page.
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    customer: booking.stripe_customer_id,
    client_reference_id: booking.ref,
    metadata: { booking_ref: booking.ref, kind: "balance" },
    payment_intent_data: { metadata: { booking_ref: booking.ref, kind: "balance" } },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "gbp",
          unit_amount: amount,
          product_data: { name: `Balance: ${product.name} on ${booking.event_date}` },
        },
      },
    ],
    success_url: `${appUrl()}/${business.slug}/booking/${booking.ref}?balance=paid`,
    cancel_url: `${appUrl()}/${business.slug}/booking/${booking.ref}`,
  }, on(business));
  return { status: "needs_customer", link: session.url! };
}
