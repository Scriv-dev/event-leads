import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { runDaily } from "@/lib/lifecycle";

// Call once a day (e.g. 8am) from a scheduler with header "Authorization: Bearer <CRON_SECRET>".
// It takes balances that are due and sends party reminders.
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "Set CRON_SECRET to use this" }, { status: 503 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }
  return NextResponse.json(await runDaily(getDb()));
}

export const GET = POST; // some schedulers can only send GET
