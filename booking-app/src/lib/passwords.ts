// Changing a hire company's admin password, and resetting it by email.

import { hashPassword, hashResetToken, newResetToken } from "./auth";
import type { DB } from "./db";
import { sendAll } from "./notify";
import { type Business, getBusinessBySlug } from "./store";

export const MIN_PASSWORD_LENGTH = 10;
const RESET_MINUTES = 60;
const MAX_RESETS_PER_HOUR = 3;

/** Sets a new password and logs out every device (session version goes up). */
export function setPassword(db: DB, businessId: number, password: string): void {
  db.prepare("UPDATE businesses SET admin_password_hash = ?, session_version = session_version + 1 WHERE id = ?").run(
    hashPassword(password),
    businessId,
  );
  db.prepare("UPDATE password_resets SET used_at = ? WHERE business_id = ? AND used_at IS NULL").run(
    new Date().toISOString(),
    businessId,
  );
}

function appUrl() {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

/**
 * Emails a reset link to the company's own bookings address. Always "succeeds" from the visitor's point of view,
 * so the form can't be used to find out which companies exist or what their email is.
 */
export async function requestReset(db: DB, slug: string, now = new Date()): Promise<void> {
  const business = getBusinessBySlug(db, slug);
  if (!business || !business.email) return;
  const recent = db
    .prepare("SELECT COUNT(*) AS n FROM password_resets WHERE business_id = ? AND created_at > ?")
    .get(business.id, new Date(now.getTime() - 3_600_000).toISOString()) as { n: number };
  if (recent.n >= MAX_RESETS_PER_HOUR) return;

  const { token, hash } = newResetToken();
  db.prepare("INSERT INTO password_resets (business_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)").run(
    business.id,
    hash,
    new Date(now.getTime() + RESET_MINUTES * 60_000).toISOString(),
    now.toISOString(),
  );
  const link = `${appUrl()}/${business.slug}/admin/reset?token=${token}`;
  await sendAll(db, business.id, null, [
    {
      kind: "password_reset",
      channel: "email",
      to: business.email,
      subject: `Reset your ${business.business_name} admin password`,
      body:
        `Someone asked to reset the admin password for ${business.business_name}.\n\n` +
        `To choose a new password, open this link within ${RESET_MINUTES} minutes:\n${link}\n\n` +
        `If this wasn't you, ignore this email: your password hasn't changed.`,
    },
  ]);
}

export type ResetResult = { ok: true; business: Business } | { ok: false; error: string };

/** Uses a reset link to set a new password. Each link works once. */
export function completeReset(db: DB, slug: string, token: string, password: string, now = new Date()): ResetResult {
  const business = getBusinessBySlug(db, slug);
  const row = business
    ? (db
        .prepare("SELECT id, expires_at, used_at FROM password_resets WHERE business_id = ? AND token_hash = ?")
        .get(business.id, hashResetToken(token)) as { id: number; expires_at: string; used_at: string | null } | undefined)
    : undefined;
  if (!business || !row || row.used_at || row.expires_at < now.toISOString()) {
    return { ok: false, error: "This reset link has expired or already been used. Please ask for a new one." };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `Please use at least ${MIN_PASSWORD_LENGTH} characters.` };
  }
  setPassword(db, business.id, password);
  return { ok: true, business: getBusinessBySlug(db, slug)! };
}
