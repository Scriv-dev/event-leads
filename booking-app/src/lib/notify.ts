// Emails and texts. Every message is saved in the `messages` table so the hire company can see what was sent.
// With no provider keys set, messages are saved with status "test" and not sent anywhere.
//   Email: Resend (RESEND_API_KEY, EMAIL_FROM)
//   Texts: Twilio (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM)

import type { DB } from "./db";
import { formatGBP } from "./money";
import { inflatableList, type Booking, type BookingExtra, type BookingItem, type Product, type Settings } from "./store";

export type Channel = "email" | "sms";
export type Message = { kind: string; channel: Channel; to: string; subject: string; body: string };

export function emailEnabled() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}
export function smsEnabled() {
  return Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM);
}

/** UK mobile numbers to international format for texts (07700 900123 → +447700900123). */
export function toE164(phone: string): string | null {
  const digits = phone.replace(/[^\d+]/g, "");
  if (/^\+44\d{10}$/.test(digits)) return digits;
  if (/^07\d{9}$/.test(digits)) return `+44${digits.slice(1)}`;
  if (/^447\d{9}$/.test(digits)) return `+${digits}`;
  return null;
}

function prettyDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

function appUrl() {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

type Ctx = { booking: Booking; product: Product; settings: Settings; extras?: BookingExtra[]; items?: BookingItem[] };

export function extrasLine(extras: BookingExtra[] = []): string {
  return extras.map((e) => `${e.qty > 1 ? `${e.qty} × ` : ""}${e.name}`).join(", ");
}

function details({ booking: b, product: p, extras, items }: Ctx) {
  return [
    `Booking reference: ${b.ref}`,
    items?.length ? `Inflatables: ${inflatableList(p.name, items).join(", ")}` : `Inflatable: ${p.name}`,
    ...(extras?.length ? [`Extras: ${extrasLine(extras)}`] : []),
    ...(b.discount_pence ? [`Package saving: ${formatGBP(b.discount_pence)}`] : []),
    `Date: ${prettyDate(b.event_date)}`,
    `Address: ${b.address_line}, ${b.postcode}`,
    `Total: ${formatGBP(b.total_pence)}${b.vat_pence ? ` (includes ${formatGBP(b.vat_pence)} VAT)` : ""}`,
    `Paid so far: ${formatGBP(b.paid_pence)}`,
    `Balance: ${b.total_pence - b.paid_pence > 0 ? formatGBP(b.total_pence - b.paid_pence) : "nothing, paid in full"}`,
  ].join("\n");
}

/** "Princess Castle" or "Princess Castle and Ball Pond", for subjects and texts. */
function names({ product, items }: Ctx): string {
  const all = inflatableList(product.name, items ?? []);
  return all.length === 1 ? all[0] : `${all.slice(0, -1).join(", ")} and ${all[all.length - 1]}`;
}

function signoff(s: Settings) {
  return `\n\nAny questions, call ${s.phone} or reply to this email.\n${s.business_name}`;
}

/** The messages for each moment in a booking's life. */
export const templates = {
  confirmed(ctx: Ctx): Message[] {
    const { booking: b, product: p, settings: s } = ctx;
    const balance = b.total_pence - b.paid_pence;
    const msgs: Message[] = [
      {
        kind: "confirmation",
        channel: "email",
        to: b.customer_email,
        subject: `You're booked: ${names(ctx)} on ${prettyDate(b.event_date)}`,
        body:
          `Hi ${b.customer_name},\n\nThanks for booking with ${s.business_name}. Here are your details:\n\n${details(ctx)}\n\n` +
          (balance > 0
            ? `We'll take the balance of ${formatGBP(balance)} from the same card ${s.balance_due_days_before} days before your party.\n`
            : "") +
          `View your booking: ${appUrl()}/${s.slug}/booking/${b.ref}\nHire terms: ${appUrl()}/${s.slug}/terms` +
          signoff(s),
      },
      {
        kind: "new_booking_alert",
        channel: "email",
        to: s.email,
        subject: `New booking: ${names(ctx)} on ${b.event_date} (${b.postcode})`,
        body: `New booking from ${b.customer_name} (${b.customer_phone}, ${b.customer_email}).\n\n${details(ctx)}\n\nSee the diary: ${appUrl()}/${s.slug}/admin`,
      },
    ];
    const mobile = toE164(b.customer_phone);
    if (mobile) {
      msgs.push({
        kind: "confirmation",
        channel: "sms",
        to: mobile,
        subject: "",
        body: `${s.business_name}: you're booked! ${names(ctx)} on ${prettyDate(b.event_date)}. Ref ${b.ref}. Details sent by email.`,
      });
    }
    return msgs;
  },

  reminder(ctx: Ctx): Message[] {
    const { booking: b, product: p, settings: s } = ctx;
    const msgs: Message[] = [
      {
        kind: "reminder",
        channel: "email",
        to: b.customer_email,
        subject: `See you soon: ${names(ctx)} on ${prettyDate(b.event_date)}`,
        body:
          `Hi ${b.customer_name},\n\nJust a reminder that we're bringing the ${names(ctx)} on ${prettyDate(b.event_date)} to ${b.address_line}, ${b.postcode}.\n\n` +
          `Before we arrive:\n- Clear the area and make sure there's a power socket within 25 metres.\n- An adult needs to supervise at all times.\n` +
          `- If it gets very windy (over ${s.max_wind_mph} mph), it can't be used safely. We'll be in touch if the forecast looks bad.\n\n${details(ctx)}` +
          signoff(s),
      },
    ];
    const mobile = toE164(b.customer_phone);
    if (mobile) {
      msgs.push({
        kind: "reminder",
        channel: "sms",
        to: mobile,
        subject: "",
        body: `${s.business_name}: see you on ${prettyDate(b.event_date)} with the ${names(ctx)}! Please have a clear space and a power socket ready.`,
      });
    }
    return msgs;
  },

  balancePaid(ctx: Ctx): Message[] {
    const { booking: b, product: p, settings: s } = ctx;
    return [
      {
        kind: "balance_paid",
        channel: "email",
        to: b.customer_email,
        subject: `Paid in full: ${names(ctx)} on ${prettyDate(b.event_date)}`,
        body: `Hi ${b.customer_name},\n\nWe've taken the balance, so your booking is now paid in full. Nothing more to pay.\n\n${details(ctx)}` + signoff(s),
      },
    ];
  },

  balanceNeedsCustomer(ctx: Ctx, link: string): Message[] {
    const { booking: b, product: p, settings: s } = ctx;
    const amount = formatGBP(b.total_pence - b.paid_pence);
    const msgs: Message[] = [
      {
        kind: "balance_link",
        channel: "email",
        to: b.customer_email,
        subject: `Please confirm your balance payment for ${prettyDate(b.event_date)}`,
        body:
          `Hi ${b.customer_name},\n\nWe tried to take the balance of ${amount} for your ${names(ctx)} booking, but your bank needs you to confirm it.\n\n` +
          `Pay securely here: ${link}\n\n${details(ctx)}` +
          signoff(s),
      },
    ];
    const mobile = toE164(b.customer_phone);
    if (mobile) {
      msgs.push({
        kind: "balance_link",
        channel: "sms",
        to: mobile,
        subject: "",
        body: `${s.business_name}: your bank needs you to confirm the ${amount} balance for ${prettyDate(b.event_date)}. We've emailed you a secure link.`,
      });
    }
    return msgs;
  },
};

export async function deliver(m: Message): Promise<{ status: "sent" | "test" | "failed"; error?: string }> {
  try {
    if (m.channel === "email") {
      if (!emailEnabled()) return { status: "test" };
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [m.to], subject: m.subject, text: m.body }),
      });
      return res.ok ? { status: "sent" } : { status: "failed", error: `Resend ${res.status}: ${(await res.text()).slice(0, 300)}` };
    }
    if (!smsEnabled()) return { status: "test" };
    const sid = process.env.TWILIO_ACCOUNT_SID!;
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        authorization: `Basic ${Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64")}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: m.to, From: process.env.TWILIO_FROM!, Body: m.body }),
    });
    return res.ok ? { status: "sent" } : { status: "failed", error: `Twilio ${res.status}: ${(await res.text()).slice(0, 300)}` };
  } catch (err) {
    return { status: "failed", error: (err as Error).message };
  }
}

/** Sends messages and records each one. Never throws: a failed email must not break a booking. */
export async function sendAll(db: DB, businessId: number, bookingRef: string | null, messages: Message[]): Promise<void> {
  const insert = db.prepare(
    "INSERT INTO messages (business_id, booking_ref, kind, channel, recipient, subject, body, status, error) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  for (const m of messages) {
    if (!m.to) continue;
    const r = await deliver(m);
    insert.run(businessId, bookingRef, m.kind, m.channel, m.to, m.subject, m.body, r.status, r.error ?? null);
    if (r.status === "failed") console.error(`Message ${m.kind}/${m.channel} for ${bookingRef} failed: ${r.error}`);
  }
}

export type StoredMessage = {
  id: number;
  booking_ref: string | null;
  kind: string;
  channel: Channel;
  recipient: string;
  subject: string;
  body: string;
  status: "sent" | "test" | "failed";
  error: string | null;
  created_at: string;
};

export function listMessages(db: DB, businessId: number, limit = 100): StoredMessage[] {
  return db
    .prepare("SELECT * FROM messages WHERE business_id = ? ORDER BY id DESC LIMIT ?")
    .all(businessId, limit) as StoredMessage[];
}
