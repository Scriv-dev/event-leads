// Works out which hire company a page belongs to, and whether the visitor is logged in as its admin.

import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { readSessionToken, SESSION_COOKIE } from "./auth";
import { getDb } from "./db";
import { type Business, getBusinessBySlug } from "./store";

export function loadBusiness(slug: string): Business {
  const business = getBusinessBySlug(getDb(), slug);
  if (!business) notFound();
  return business;
}

export async function isAdminOf(business: Business): Promise<boolean> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = readSessionToken(token);
  return session?.businessId === business.id && session.version === business.session_version;
}

/** For admin pages and actions: returns the business, or sends the visitor to the login page. */
export async function requireAdmin(slug: string): Promise<Business> {
  const business = loadBusiness(slug);
  if (!(await isAdminOf(business))) redirect(`/${business.slug}/admin/login`);
  return business;
}
