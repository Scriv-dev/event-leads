// Passwords and login sessions for each hire company's admin pages.

import crypto from "node:crypto";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 32).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const actual = crypto.scryptSync(password, salt, 32);
  const expected = Buffer.from(hash, "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(actual, expected);
}

let devSecret: string | undefined;
function secret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production") throw new Error("Set SESSION_SECRET");
  devSecret ??= crypto.randomBytes(32).toString("hex"); // dev only: logins reset when the server restarts
  return devSecret;
}

const SESSION_DAYS = 14;
export const SESSION_COOKIE = "hb_admin";

function sign(payload: string): string {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

/** A signed token saying "logged in as admin of business N until time T". */
export function createSessionToken(businessId: number, now = Date.now()): string {
  const payload = `${businessId}.${now + SESSION_DAYS * 86_400_000}`;
  return `${payload}.${sign(payload)}`;
}

/** Returns the business id the token is valid for, or null. */
export function readSessionToken(token: string | undefined, now = Date.now()): number | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [id, expires, sig] = parts;
  const expected = sign(`${id}.${expires}`);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  if (Number(expires) < now) return null;
  return Number(id);
}

export const SESSION_MAX_AGE = SESSION_DAYS * 86_400;
