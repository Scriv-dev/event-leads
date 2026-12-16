import { NextResponse } from "next/server";
import { cancelBooking, createBooking, type BookingInput } from "@/lib/bookings";
import { confirmAndNotify } from "@/lib/lifecycle";
import { getDb } from "@/lib/db";
import { getBusinessBySlug, getProduct } from "@/lib/store";
import { createDepositCheckout, stripeEnabled } from "@/lib/stripe";

const str = (v: unknown) => (typeof v === "string" ? v : "");

export async function POST(req: Request, { params }: { params: Promise<{ business: string }> }) {
  const db = getDb();
  const business = getBusinessBySlug(db, (await params).business);
  if (!business) return NextResponse.json({ error: "Not found." }, { status: 404 });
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
    extras: Array.isArray(body.extras)
      ? body.extras.slice(0, 50).map((e: { extraId?: unknown; qty?: unknown }) => ({ extraId: Number(e?.extraId), qty: Number(e?.qty) }))
      : [],
    bundleId: body.bundleId ? Number(body.bundleId) : null,
    moreProductIds: Array.isArray(body.moreProductIds) ? body.moreProductIds.slice(0, 20).map(Number).filter(Number.isFinite) : [],
    moreItems: Array.isArray(body.moreItems)
      ? body.moreItems.slice(0, 20).map((i: { productId?: unknown; qty?: unknown }) => ({ productId: Number(i?.productId), qty: Number(i?.qty) }))
      : [],
  };

  const useStripe = stripeEnabled();
  if (useStripe && !business.stripe_account_id && process.env.NODE_ENV === "production") {
    // Never take a customer's money into the platform's own account by mistake.
    return NextResponse.json(
      { error: `${business.business_name} hasn't finished setting up card payments yet. Please call them to book.` },
      { status: 503 },
    );
  }
  const result = createBooking(db, business.id, input, useStripe ? "stripe" : "simulated");
  if (!result.ok) return NextResponse.json({ error: result.error, field: result.field }, { status: 422 });
  const booking = result.booking;

  if (!useStripe) {
    // No Stripe keys: confirm straight away and record the deposit as simulated (no money taken).
    await confirmAndNotify(db, booking.ref, { amountPence: booking.deposit_pence });
    return NextResponse.json({ redirect: `/${business.slug}/booking/${booking.ref}` });
  }

  try {
    const url = await createDepositCheckout(booking, getProduct(db, booking.product_id)!, business);
    return NextResponse.json({ redirect: url });
  } catch (err) {
    console.error("Stripe checkout failed", err);
    cancelBooking(db, booking.ref); // release the hold
    return NextResponse.json({ error: "We couldn't start the payment. Please try again in a moment." }, { status: 502 });
  }
}
