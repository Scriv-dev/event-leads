import { NextResponse } from "next/server";
import { monthAvailability } from "@/lib/bookings";
import { getDb } from "@/lib/db";
import { getBusinessBySlug, getProduct } from "@/lib/store";

export async function GET(req: Request, { params }: { params: Promise<{ business: string }> }) {
  const url = new URL(req.url);
  const productId = Number(url.searchParams.get("product"));
  const month = url.searchParams.get("month") ?? "";
  if (!/^\d{4}-\d{2}$/.test(month)) return NextResponse.json({ error: "Bad month" }, { status: 400 });
  const db = getDb();
  const business = getBusinessBySlug(db, (await params).business);
  const product = getProduct(db, productId);
  if (!business || !product || !product.active || product.business_id !== business.id) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ days: monthAvailability(db, product, month) });
}
