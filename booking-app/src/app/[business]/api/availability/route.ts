import { NextResponse } from "next/server";
import { checkDate, extrasLeft, monthAvailability, productsFree } from "@/lib/bookings";
import { getDb } from "@/lib/db";
import { getBusinessBySlug, getProduct } from "@/lib/store";

// ?product=ID&month=YYYY-MM: which days the inflatable is free.
// ?date=YYYY-MM-DD: how many of each extra are left that day (null = no limit), and which inflatables are free.
export async function GET(req: Request, { params }: { params: Promise<{ business: string }> }) {
  const url = new URL(req.url);
  const db = getDb();
  const business = getBusinessBySlug(db, (await params).business);
  if (!business) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const date = url.searchParams.get("date");
  if (date !== null) {
    if (checkDate(date)) return NextResponse.json({ error: "Bad date" }, { status: 400 });
    return NextResponse.json({ date, extrasLeft: extrasLeft(db, business.id, date), productsFree: productsFree(db, business.id, date) });
  }

  const month = url.searchParams.get("month") ?? "";
  if (!/^\d{4}-\d{2}$/.test(month)) return NextResponse.json({ error: "Bad month" }, { status: 400 });
  const product = getProduct(db, Number(url.searchParams.get("product")));
  if (!product || !product.active || product.business_id !== business.id) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ days: monthAvailability(db, product, month) });
}
