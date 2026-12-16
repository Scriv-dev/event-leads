"use server";

// The platform owner's actions. /platform is protected by PLATFORM_PASSWORD in src/middleware.ts,
// and each action checks that again, because server actions can be called directly.

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { hashPassword } from "@/lib/auth";
import { getDb, seedDemoBusiness } from "@/lib/db";
import { getBusiness, getBusinessBySlug, RESERVED_SLUGS, SLUG_RE } from "@/lib/store";
import { sendAll } from "@/lib/notify";
import { ownerReply } from "@/lib/support";

async function requirePlatform() {
  const password = process.env.PLATFORM_PASSWORD;
  const [scheme, encoded] = ((await headers()).get("authorization") ?? "").split(" ");
  const [user, pass] = scheme === "Basic" && encoded ? Buffer.from(encoded, "base64").toString().split(":") : [];
  if (!password || user !== "platform" || pass !== password) throw new Error("Not allowed");
}

export type CreateState = { error?: string; created?: string };

export async function createBusinessAction(_: CreateState, f: FormData): Promise<CreateState> {
  await requirePlatform();
  const db = getDb();
  const name = String(f.get("name") ?? "").trim();
  const slug = String(f.get("slug") ?? "").trim().toLowerCase();
  const email = String(f.get("email") ?? "").trim();
  const phone = String(f.get("phone") ?? "").trim();
  const password = String(f.get("password") ?? "");
  const withDemo = f.get("demo_data") === "on";

  if (!name) return { error: "Enter the company name." };
  if (!SLUG_RE.test(slug) || RESERVED_SLUGS.has(slug)) {
    return { error: "The web address can only use lowercase letters, numbers and dashes (e.g. cream-castles)." };
  }
  if (getBusinessBySlug(db, slug)) return { error: `The address /${slug} is already taken.` };
  if (password.length < 10) return { error: "The admin password needs at least 10 characters." };

  if (withDemo) {
    const id = seedDemoBusiness(db, slug, name, password);
    db.prepare("UPDATE businesses SET email = ?, phone = ? WHERE id = ?").run(email, phone, id);
  } else {
    db.prepare(
      "INSERT INTO businesses (slug, business_name, email, phone, admin_password_hash) VALUES (?, ?, ?, ?, ?)",
    ).run(slug, name, email, phone, hashPassword(password));
  }
  revalidatePath("/platform");
  return { created: slug };
}

export async function setStripeAccountAction(f: FormData) {
  await requirePlatform();
  const id = Number(f.get("id"));
  const account = String(f.get("stripe_account_id") ?? "").trim();
  if (account && !/^acct_[A-Za-z0-9]+$/.test(account)) return;
  getDb().prepare("UPDATE businesses SET stripe_account_id = ? WHERE id = ?").run(account || null, id);
  revalidatePath("/platform");
}

const DOMAIN_RE = /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;

export async function setCustomDomainAction(f: FormData) {
  await requirePlatform();
  const id = Number(f.get("id"));
  const domain = String(f.get("custom_domain") ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (domain && !DOMAIN_RE.test(domain)) return;
  try {
    getDb().prepare("UPDATE businesses SET custom_domain = ? WHERE id = ?").run(domain || null, id);
  } catch {
    return; // already used by another company
  }
  revalidatePath("/platform");
}

export async function ownerReplyAction(f: FormData) {
  await requirePlatform();
  const businessId = parseInt(String(f.get("business_id") ?? ""), 10);
  const message = String(f.get("message") ?? "");
  const db = getDb();
  const business = Number.isFinite(businessId) ? getBusiness(db, businessId) : undefined;
  if (business && ownerReply(db, business.id, message) && business.email) {
    const link = `${(process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "")}/${business.slug}/admin/help`;
    await sendAll(db, business.id, null, [
      { kind: "support_reply", channel: "email", to: business.email, subject: "We've replied to your help message",
        body: `Hello ${business.business_name},\n\nWe've replied to your message on the Help page:\n\n${message.trim()}\n\nSee the conversation: ${link}` },
    ]);
  }
  revalidatePath("/platform/support");
}
