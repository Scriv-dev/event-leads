import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getBusinessByDomain } from "@/lib/store";

// Used by the middleware to find which hire company owns a custom domain (e.g. www.creamcastles.co.uk).
export async function GET(req: Request) {
  const host = (new URL(req.url).searchParams.get("host") ?? "").toLowerCase();
  const business = host ? getBusinessByDomain(getDb(), host) : undefined;
  return NextResponse.json({ slug: business?.slug ?? null }, { headers: { "cache-control": "no-store" } });
}
