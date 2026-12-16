"use server";

import { revalidatePath } from "next/cache";
import { cancelBooking, recordBalancePaid } from "@/lib/bookings";
import { getDb } from "@/lib/db";
import { parsePounds } from "@/lib/money";
import { getBookingByRef, getProduct } from "@/lib/store";
import { chargeBalance, stripeEnabled } from "@/lib/stripe";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const int = (f: FormData, k: string, fallback = 0) => {
  const n = parseInt(text(f, k), 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};
const pence = (f: FormData, k: string) => parsePounds(text(f, k)) ?? 0;

export async function chargeBalanceAction(f: FormData) {
  const db = getDb();
  const booking = getBookingByRef(db, text(f, "ref"));
  if (!booking || booking.status !== "confirmed") return;
  if (!stripeEnabled() || booking.payment_mode === "simulated") {
    recordBalancePaid(db, booking.ref); // test mode: mark as paid, no money moves
  } else {
    const r = await chargeBalance(booking, getProduct(db, booking.product_id)!);
    if (r.status === "paid") recordBalancePaid(db, booking.ref);
    else if (r.status === "needs_customer")
      db.prepare("UPDATE bookings SET balance_payment_link = ? WHERE ref = ?").run(r.link, booking.ref);
    else console.error(`Balance charge failed for ${booking.ref}: ${r.message}`);
  }
  revalidatePath("/admin");
}

export async function cancelBookingAction(f: FormData) {
  cancelBooking(getDb(), text(f, "ref"));
  revalidatePath("/admin");
}

export async function saveProductAction(f: FormData) {
  const db = getDb();
  const id = int(f, "id");
  const name = text(f, "name");
  if (!name) return;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const values = [
    name,
    text(f, "description"),
    pence(f, "price"),
    int(f, "quantity", 1),
    text(f, "size_text"),
    text(f, "suitable_for"),
    f.get("indoor_ok") === "on" ? 1 : 0,
    text(f, "pipa_tag").toUpperCase(),
    text(f, "pipa_expiry") || null,
    f.get("active") === "on" ? 1 : 0,
  ];
  if (id && getProduct(db, id)) {
    db.prepare(
      `UPDATE products SET name=?, description=?, price_pence=?, quantity=?, size_text=?, suitable_for=?, indoor_ok=?,
       pipa_tag=?, pipa_expiry=?, active=? WHERE id=?`,
    ).run(...values, id);
  } else {
    let unique = slug || "item";
    for (let i = 2; db.prepare("SELECT 1 FROM products WHERE slug = ?").get(unique); i++) unique = `${slug}-${i}`;
    db.prepare(
      `INSERT INTO products (name, description, price_pence, quantity, size_text, suitable_for, indoor_ok, pipa_tag,
       pipa_expiry, active, slug) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    ).run(...values, unique);
  }
  revalidatePath("/admin/setup");
}

export async function saveZoneAction(f: FormData) {
  const db = getDb();
  const id = int(f, "id");
  const name = text(f, "name");
  const codes = text(f, "outward_codes")
    .toUpperCase()
    .split(/[\s,]+/)
    .filter(Boolean)
    .join(",");
  if (!name || !codes) return;
  const values = [name, codes, pence(f, "charge"), pence(f, "min_order")];
  if (id) db.prepare("UPDATE delivery_zones SET name=?, outward_codes=?, charge_pence=?, min_order_pence=? WHERE id=?").run(...values, id);
  else db.prepare("INSERT INTO delivery_zones (name, outward_codes, charge_pence, min_order_pence) VALUES (?,?,?,?)").run(...values);
  revalidatePath("/admin/setup");
}

export async function deleteZoneAction(f: FormData) {
  getDb().prepare("DELETE FROM delivery_zones WHERE id = ?").run(int(f, "id"));
  revalidatePath("/admin/setup");
}

export async function saveSettingsAction(f: FormData) {
  const policy = text(f, "weather_policy");
  getDb()
    .prepare(
      `UPDATE settings SET business_name=?, phone=?, email=?, vat_registered=?, deposit_percent=?, deposit_min_pence=?,
       balance_due_days_before=?, weather_policy=?, cancellation_free_days=?, cancellation_fee_percent=? WHERE id=1`,
    )
    .run(
      text(f, "business_name") || "My Hire Company",
      text(f, "phone"),
      text(f, "email"),
      f.get("vat_registered") === "on" ? 1 : 0,
      Math.min(100, int(f, "deposit_percent", 25)),
      pence(f, "deposit_min"),
      int(f, "balance_due_days_before", 7),
      ["full_refund", "credit_or_refund", "credit_only"].includes(policy) ? policy : "full_refund",
      int(f, "cancellation_free_days", 14),
      Math.min(100, int(f, "cancellation_fee_percent", 50)),
    );
  revalidatePath("/", "layout");
}
