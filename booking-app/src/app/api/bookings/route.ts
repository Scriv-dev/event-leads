import { NextResponse } from "next/server";
import { cancelBooking, createBooking, type BookingInput } from "@/lib/bookings";
import { confirmAndNotify } from "@/lib/lifecycle";
import { getDb } from "@/lib/db";
import { getProduct, getSettings } from "@/lib/store";
import { createDepositCheckout, stripeEnabled } from "@/lib/stripe";

const str = (v: unknown) => (typeof v === "string" ? v : "");

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const checks = (body.siteChecks ?? {}) as Record<string, unknown>;
  const input: BookingInput = {
    productId: Number(body.productId),
    date: str(body.date),
    name: str(body.name),
    email: str(body.email),
    phone: str(body.phone),
    addressLine: str(body.addressLine),
    postcode: str(body.postcode),
    surface: str(body.surface),
    siteChecks: {
      spaceConfirmed: checks.spaceConfirmed === true,
      powerWithin25m: checks.powerWithin25m === true,
      flatGround: checks.flatGround === true,
    },
    agreedTerms: body.agreedTerms === true,
    signedName: str(body.signedName),
    marketingOptIn: body.marketingOptIn === true,
  };

  const db = getDb();
  const useStripe = stripeEnabled();
  const result = createBooking(db, input, useStripe ? "stripe" : "simulated");
  if (!result.ok) return NextResponse.json({ error: result.error, field: result.field }, { status: 422 });
  const booking = result.booking;

  if (!useStripe) {
    // No Stripe keys: confirm straight away and record the deposit as simulated (no money taken).
    await confirmAndNotify(db, booking.ref, { amountPence: booking.deposit_pence });
    return NextResponse.json({ redirect: `/booking/${booking.ref}` });
  }

  try {
    const url = await createDepositCheckout(booking, getProduct(db, booking.product_id)!, getSettings(db).hold_minutes);
    return NextResponse.json({ redirect: url });
  } catch (err) {
    console.error("Stripe checkout failed", err);
    cancelBooking(db, booking.ref); // release the hold
    return NextResponse.json({ error: "We couldn't start the payment. Please try again in a moment." }, { status: 502 });
  }
}
