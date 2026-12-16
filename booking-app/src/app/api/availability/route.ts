import { NextResponse } from "next/server";
import { monthAvailability } from "@/lib/bookings";
import { getDb } from "@/lib/db";
import { getProduct } from "@/lib/store";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const productId = Number(url.searchParams.get("product"));
  const month = url.searchParams.get("month") ?? "";
  if (!/^\d{4}-\d{2}$/.test(month)) return NextResponse.json({ error: "Bad month" }, { status: 400 });
  const db = getDb();
  const product = getProduct(db, productId);
  if (!product || !product.active) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ days: monthAvailability(db, product, month) });
}
