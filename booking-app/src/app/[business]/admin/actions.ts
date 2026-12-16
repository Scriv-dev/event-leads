"use server";

// Every action checks the visitor is logged in as this hire company's admin, and only touches that company's rows.

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE, verifyPassword } from "@/lib/auth";
import { cancelBooking } from "@/lib/bookings";
import { getDb } from "@/lib/db";
import { takeBalance } from "@/lib/lifecycle";
import { parsePounds } from "@/lib/money";
import { getBookingByRef, getBusinessBySlug, getProduct } from "@/lib/store";
import { completeReset, requestReset, setPassword } from "@/lib/passwords";
import { requireAdmin } from "@/lib/tenant";
import { startConnectOnboarding, stripeEnabled } from "@/lib/stripe";
import { askSupport, MAX_MESSAGE_LENGTH } from "@/lib/support";
import { saveUpload } from "@/lib/images";
import { isHexColor, THEME_IDS, type ThemeId } from "@/lib/themes";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const int = (f: FormData, k: string, fallback = 0) => {
  const n = parseInt(text(f, k), 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};
const pence = (f: FormData, k: string) => parsePounds(text(f, k)) ?? 0;

export type LoginState = { error?: string };

export async function loginAction(_: LoginState, f: FormData): Promise<LoginState> {
  const business = getBusinessBySlug(getDb(), text(f, "business"));
  // Same wait and message whether or not the company exists, so the form doesn't reveal which ones do.
  const ok = business ? verifyPassword(text(f, "password"), business.admin_password_hash) : (verifyPassword("x", "scrypt:00:00"), false);
  if (!business || !ok) return { error: "That password isn't right." };
  (await cookies()).set(SESSION_COOKIE, createSessionToken(business.id, business.session_version), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  redirect(`/${business.slug}/admin`);
}

export async function logoutAction(f: FormData) {
  (await cookies()).delete(SESSION_COOKIE);
  redirect(`/${text(f, "business")}/admin/login`);
}

export async function chargeBalanceAction(f: FormData) {
  const business = await requireAdmin(text(f, "business"));
  const db = getDb();
  const booking = getBookingByRef(db, text(f, "ref"));
  if (booking?.business_id === business.id) await takeBalance(db, booking.ref);
  revalidatePath(`/${business.slug}/admin`);
}

export async function cancelBookingAction(f: FormData) {
  const business = await requireAdmin(text(f, "business"));
  const db = getDb();
  const booking = getBookingByRef(db, text(f, "ref"));
  if (booking?.business_id === business.id) cancelBooking(db, booking.ref);
  revalidatePath(`/${business.slug}/admin`);
}

export async function saveProductAction(f: FormData) {
  const business = await requireAdmin(text(f, "business"));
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
  const photo = await saveUpload(db, business.id, f.get("photo"));
  if (photo && "error" in photo) redirect(`/${business.slug}/admin/setup?photo_error=${encodeURIComponent(photo.error)}`);
  const existing = id ? getProduct(db, id) : undefined;
  let productId = existing && existing.business_id === business.id ? existing.id : 0;
  if (productId) {
    db.prepare(
      `UPDATE products SET name=?, description=?, price_pence=?, quantity=?, size_text=?, suitable_for=?, indoor_ok=?,
       pipa_tag=?, pipa_expiry=?, active=? WHERE id=? AND business_id=?`,
    ).run(...values, id, business.id);
  } else if (!id) {
    let unique = slug || "item";
    for (let i = 2; db.prepare("SELECT 1 FROM products WHERE business_id = ? AND slug = ?").get(business.id, unique); i++) {
      unique = `${slug}-${i}`;
    }
    productId = Number(
      db
        .prepare(
          `INSERT INTO products (name, description, price_pence, quantity, size_text, suitable_for, indoor_ok, pipa_tag,
           pipa_expiry, active, slug, business_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        )
        .run(...values, unique, business.id).lastInsertRowid,
    );
  }
  if (productId && photo && "id" in photo) {
    db.prepare("UPDATE products SET image_id = ? WHERE id = ? AND business_id = ?").run(photo.id, productId, business.id);
  } else if (productId && f.get("remove_photo") === "on") {
    db.prepare("UPDATE products SET image_id = NULL WHERE id = ? AND business_id = ?").run(productId, business.id);
  }
  revalidatePath(`/${business.slug}/admin/setup`);
  revalidatePath(`/${business.slug}`);
}

export async function saveZoneAction(f: FormData) {
  const business = await requireAdmin(text(f, "business"));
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
  if (id) {
    db.prepare(
      "UPDATE delivery_zones SET name=?, outward_codes=?, charge_pence=?, min_order_pence=? WHERE id=? AND business_id=?",
    ).run(...values, id, business.id);
  } else {
    db.prepare(
      "INSERT INTO delivery_zones (name, outward_codes, charge_pence, min_order_pence, business_id) VALUES (?,?,?,?,?)",
    ).run(...values, business.id);
  }
  revalidatePath(`/${business.slug}/admin/setup`);
}

export async function deleteZoneAction(f: FormData) {
  const business = await requireAdmin(text(f, "business"));
  const db = getDb();
  const id = int(f, "id");
  const inUse = db.prepare("SELECT 1 FROM bookings WHERE zone_id = ? LIMIT 1").get(id);
  if (inUse) {
    // Bookings point at this area, so keep it but stop new bookings using it.
    db.prepare("UPDATE delivery_zones SET outward_codes = '' WHERE id = ? AND business_id = ?").run(id, business.id);
  } else {
    db.prepare("DELETE FROM delivery_zones WHERE id = ? AND business_id = ?").run(id, business.id);
  }
  revalidatePath(`/${business.slug}/admin/setup`);
}

export async function saveSettingsAction(f: FormData) {
  const business = await requireAdmin(text(f, "business"));
  const db = getDb();
  const policy = text(f, "weather_policy");
  db.prepare(
    `UPDATE businesses SET business_name=?, phone=?, email=?, vat_registered=?, deposit_percent=?, deposit_min_pence=?,
     balance_due_days_before=?, weather_policy=?, cancellation_free_days=?, cancellation_fee_percent=? WHERE id=?`,
  ).run(
    text(f, "business_name") || business.business_name,
    text(f, "phone"),
    text(f, "email"),
    f.get("vat_registered") === "on" ? 1 : 0,
    Math.min(100, int(f, "deposit_percent", 25)),
    pence(f, "deposit_min"),
    int(f, "balance_due_days_before", 7),
    ["full_refund", "credit_or_refund", "credit_only"].includes(policy) ? policy : "full_refund",
    int(f, "cancellation_free_days", 14),
    Math.min(100, int(f, "cancellation_fee_percent", 50)),
    business.id,
  );
  const newPassword = text(f, "new_password");
  if (newPassword.length >= 10) {
    setPassword(db, business.id, newPassword);
    // The password change logged out every device, including this one: log this one back in.
    (await cookies()).set(SESSION_COOKIE, createSessionToken(business.id, business.session_version + 1), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
  }
  revalidatePath(`/${business.slug}`, "layout");
}

export type ResetState = { error?: string; sent?: boolean };

export async function requestResetAction(_: ResetState, f: FormData): Promise<ResetState> {
  await requestReset(getDb(), text(f, "business"));
  return { sent: true };
}

export async function completeResetAction(_: ResetState, f: FormData): Promise<ResetState> {
  const password = String(f.get("password") ?? "");
  if (password !== String(f.get("confirm") ?? "")) return { error: "The two passwords don't match." };
  const r = completeReset(getDb(), text(f, "business"), text(f, "token"), password);
  if (!r.ok) return { error: r.error };
  (await cookies()).set(SESSION_COOKIE, createSessionToken(r.business.id, r.business.session_version), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  redirect(`/${r.business.slug}/admin`);
}

export async function connectStripeAction(f: FormData) {
  const business = await requireAdmin(text(f, "business"));
  if (!stripeEnabled()) return;
  const { accountId, url } = await startConnectOnboarding(business);
  if (accountId !== business.stripe_account_id) {
    getDb().prepare("UPDATE businesses SET stripe_account_id = ? WHERE id = ?").run(accountId, business.id);
  }
  redirect(url);
}

export type HelpState = { error?: string; flagged?: boolean; sentAt?: number };

export async function askHelpAction(_: HelpState, f: FormData): Promise<HelpState> {
  const business = await requireAdmin(text(f, "business"));
  const message = text(f, "message");
  if (!message) return { error: "Type your question first." };
  if (message.length > MAX_MESSAGE_LENGTH) return { error: `Please keep it under ${MAX_MESSAGE_LENGTH} characters.` };
  const { flagged } = await askSupport(getDb(), business, message);
  revalidatePath(`/${business.slug}/admin/help`);
  return { flagged, sentAt: Date.now() };
}

export async function saveExtraAction(f: FormData) {
  const business = await requireAdmin(text(f, "business"));
  const db = getDb();
  const id = int(f, "id");
  const name = text(f, "name");
  if (!name) return;
  const values = [
    name,
    text(f, "description"),
    pence(f, "price"),
    int(f, "quantity", 1),
    Math.max(1, int(f, "max_per_booking", 1)),
    f.get("active") === "on" ? 1 : 0,
  ];
  if (id) {
    db.prepare(
      "UPDATE extras SET name=?, description=?, price_pence=?, quantity=?, max_per_booking=?, active=? WHERE id=? AND business_id=?",
    ).run(...values, id, business.id);
  } else {
    db.prepare(
      "INSERT INTO extras (name, description, price_pence, quantity, max_per_booking, active, business_id) VALUES (?,?,?,?,?,?,?)",
    ).run(...values, business.id);
  }
  revalidatePath(`/${business.slug}/admin/setup`);
}

export async function saveBundleAction(f: FormData) {
  const business = await requireAdmin(text(f, "business"));
  const db = getDb();
  const id = int(f, "id");
  const name = text(f, "name");
  const product = getProduct(db, int(f, "product_id"));
  if (!name || !product || product.business_id !== business.id) return;
  const ownExtras = new Set(
    (db.prepare("SELECT id FROM extras WHERE business_id = ?").all(business.id) as { id: number }[]).map((r) => r.id),
  );
  const extraIds = f
    .getAll("extra_ids")
    .map((v) => parseInt(String(v), 10))
    .filter((n) => ownExtras.has(n));
  const values = [name, text(f, "description"), product.id, pence(f, "discount"), f.get("active") === "on" ? 1 : 0];
  db.transaction(() => {
    let bundleId = id;
    if (id) {
      const r = db
        .prepare("UPDATE bundles SET name=?, description=?, product_id=?, discount_pence=?, active=? WHERE id=? AND business_id=?")
        .run(...values, id, business.id);
      if (r.changes === 0) return;
    } else {
      bundleId = Number(
        db
          .prepare("INSERT INTO bundles (name, description, product_id, discount_pence, active, business_id) VALUES (?,?,?,?,?,?)")
          .run(...values, business.id).lastInsertRowid,
      );
    }
    db.prepare("DELETE FROM bundle_extras WHERE bundle_id = ?").run(bundleId);
    const add = db.prepare("INSERT INTO bundle_extras (bundle_id, extra_id, qty) VALUES (?, ?, 1)");
    for (const e of extraIds) add.run(bundleId, e);
  })();
  revalidatePath(`/${business.slug}/admin/setup`);
}

export async function saveLookAction(f: FormData) {
  const business = await requireAdmin(text(f, "business"));
  const db = getDb();
  const back = `/${business.slug}/admin/look`;
  const theme = text(f, "theme");
  if (!THEME_IDS.includes(theme as ThemeId)) redirect(`${back}?error=${encodeURIComponent("Please choose a template.")}`);
  const color = text(f, "brand_color");
  const brandColor = f.get("use_template_colour") === "on" || !isHexColor(color) ? null : color.toLowerCase();
  const logo = await saveUpload(db, business.id, f.get("logo"));
  if (logo && "error" in logo) redirect(`${back}?error=${encodeURIComponent(logo.error)}`);
  let logoId = business.logo_image_id;
  if (logo && "id" in logo) logoId = logo.id;
  else if (f.get("remove_logo") === "on") logoId = null;
  db.prepare("UPDATE businesses SET theme = ?, brand_color = ?, tagline = ?, about_text = ?, logo_image_id = ? WHERE id = ?").run(
    theme,
    brandColor,
    text(f, "tagline").slice(0, 120),
    text(f, "about_text").slice(0, 2000),
    logoId,
    business.id,
  );
  revalidatePath(`/${business.slug}`, "layout");
  redirect(`${back}?saved=1`);
}
