// Help chat for hire companies. An AI assistant answers how-to questions about the booking system.
// Anything about a booking or money is flagged and the platform owner is alerted straight away
// by email and text, because those are the moments a hire company wants a person.
//
// The AI is Claude, through Anthropic's API (ANTHROPIC_API_KEY). Without a key, nothing is answered
// automatically: every message is flagged so the owner sees it.

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { DB } from "./db";
import { formatGBP } from "./money";
import { deliver, toE164, type Message } from "./notify";
import { listExtras, listProducts, listZones, type Business } from "./store";

export type SupportMessage = {
  id: number;
  business_id: number;
  sender: "company" | "ai" | "owner";
  body: string;
  flagged: number;
  topic: string | null;
  summary: string | null;
  alert_status: string | null;
  resolved_at: string | null;
  created_at: string;
};

export const TOPICS = ["booking", "money", "account", "how_to", "bug", "other"] as const;

export const AiAnswer = z.object({
  reply: z.string().describe("The reply to show the hire company, in plain friendly British English."),
  needs_owner: z
    .boolean()
    .describe("True if a person must see this: anything about a specific booking, money, payments, refunds, Stripe, payouts, fees, a customer dispute, lost data, or the user asks for a person."),
  topic: z.enum(TOPICS),
  summary: z.string().describe("One line for the owner: who needs what. Empty if needs_owner is false."),
});
export type AiAnswer = z.infer<typeof AiAnswer>;

/** Answers with an AI. Replaced in tests. */
export type Answerer = (system: string, history: Anthropic.Beta.BetaMessageParam[]) => Promise<AiAnswer>;

export const MAX_MESSAGE_LENGTH = 2000;

// A safety net on top of the AI's own judgement: money words always reach the owner.
const MONEY_RE =
  /\b(refunds?|refunded|charged?|charges|charging|payments?|paid|pay|money|deposits?|balance|stripe|payouts?|bank|invoices?|fees?|£\s?\d|chargebacks?|disputes?)\b/i;

export function aiEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

function ownerName(): string {
  return process.env.PLATFORM_OWNER_NAME || "our support team";
}

// ---- what the AI knows ----

const PRODUCT_GUIDE = `
How the booking system works (for hire companies):
- Diary (admin home): upcoming bookings by date, with customer details, what's paid and what's owed. "Take balance now" charges the saved card. "Cancel" cancels a booking and frees the date.
- Products, areas and settings: add or edit inflatables (name, price, how many you own, size, ages, indoor OK, PIPA tag and test expiry date). Bookings are blocked for dates after a PIPA test expires, so keep expiry dates up to date. Delivery areas are lists of postcode starts (e.g. S66, S65) with a delivery charge and a minimum order; customers outside every area can't book. Settings cover deposit percentage and minimum, how many days before the party the balance is taken, VAT, wind limit, weather and cancellation policy, contact details and the admin password.
- A customer can add more inflatables to the same booking ("Add another inflatable" on the booking page), for one delivery charge; each is checked for availability and safety tests.
- Extras and packages (also on Products, areas and settings): extras are add-ons customers tick when booking (generator, crash mats, popcorn machine, party bags); set the price, how many you own (0 = no limit) and the most per booking, and the system stops more being booked on one day than you own. Packages are an inflatable plus chosen extras with a set saving, shown on that inflatable's page.
- Prices customers see always include delivery for their postcode and VAT, as UK law expects. There are no card surcharges.
- A booking: the customer picks a date on the calendar, enters their postcode and details, and pays a deposit by card. The date is held for a short time while they pay, so two people can't book the same inflatable for the same day. The card is saved and the balance is taken automatically a few days before the party; if their bank asks them to confirm, they're emailed a secure link.
- Emails and texts: confirmation to the customer, a reminder two days before, a receipt when the balance is paid, and a new-booking alert to the hire company. The Emails and texts page lists every message and whether it was sent.
- Card payments: "Connect with Stripe" sets up the company's own Stripe account; deposits and balances go straight into it, and Stripe pays out to their bank. Payouts, disputes and refunds are handled in Stripe.
- Forgotten password: use "Forgotten your password?" on the login page; a link goes to the company's bookings email and works for one hour.
- Own web address: the platform owner can point the company's own domain (e.g. www.example.co.uk) at its booking site.
`.trim();

export function systemPrompt(business: Business, db: DB): string {
  const products = listProducts(db, business.id);
  const zones = listZones(db, business.id);
  const extras = listExtras(db, business.id);
  return `You are the help assistant inside a booking system for UK bouncy castle and inflatable hire companies. You are talking to staff at one hire company, through the Help page in their admin.

${PRODUCT_GUIDE}

This company's setup:
- Name: ${business.business_name}; bookings email: ${business.email || "not set"}; phone: ${business.phone || "not set"}
- Card payments: ${business.stripe_account_id ? "Stripe connected" : "Stripe not connected yet"}
- Own domain: ${business.custom_domain || "none"}
- Deposit: ${business.deposit_percent}% (minimum ${formatGBP(business.deposit_min_pence)}); balance taken ${business.balance_due_days_before} days before; VAT registered: ${business.vat_registered ? `yes, ${business.vat_rate_percent}%` : "no"}
- Products (${products.length}): ${products.map((p) => `${p.name} ${formatGBP(p.price_pence)}${p.active ? "" : " (hidden)"}${p.pipa_expiry ? `, PIPA test expires ${p.pipa_expiry}` : ""}`).join("; ") || "none yet"}
- Extras (${extras.length}): ${extras.map((e) => `${e.name} ${formatGBP(e.price_pence)}`).join("; ") || "none yet"}
- Delivery areas (${zones.length}): ${zones.map((z) => `${z.name} (${z.outward_codes}) ${formatGBP(z.charge_pence)}`).join("; ") || "none yet"}

How to answer:
- Be short, friendly and practical. Say which page and button to use. Plain British English, no jargon.
- Only describe features listed above. If you're not sure the system can do something, say so; never invent a feature.
- You can't see or change bookings, payments or settings, and you can't make refunds or promises about money. Never say something has been done.
- Set needs_owner to true for anything about a specific booking, a customer, money, payments, refunds, deposits, balances, Stripe, payouts, fees, a dispute, something that looks broken or lost, or when they ask for a person. Then still help where you safely can, and say ${ownerName()} has been alerted and will get back to them.
- Messages from "${ownerName()}" earlier in the conversation are from a person on our team; don't contradict them.`;
}

// ---- Claude ----

let client: Anthropic | null = null;

export const claudeAnswer: Answerer = async (system, history) => {
  client ??= new Anthropic();
  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default", // if the model declines, Anthropic retries on a fallback model
    output_config: { effort: "low", format: betaZodOutputFormat(AiAnswer) },
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages: history,
  });
  if (response.stop_reason === "refusal" || !response.parsed_output) {
    return {
      reply: `I can't help with that one, so I've passed it to ${ownerName()}.`,
      needs_owner: true,
      topic: "other",
      summary: "The AI couldn't answer this message.",
    };
  }
  return response.parsed_output;
};

// ---- the conversation ----

export function listSupport(db: DB, businessId: number, limit = 200): SupportMessage[] {
  return (
    db.prepare("SELECT * FROM support_messages WHERE business_id = ? ORDER BY id DESC LIMIT ?").all(businessId, limit) as SupportMessage[]
  ).reverse();
}

/** Flagged company messages the owner hasn't answered yet, newest first, across all companies. */
export function listOpenFlags(db: DB): (SupportMessage & { business_name: string; slug: string })[] {
  return db
    .prepare(
      `SELECT s.*, b.business_name, b.slug FROM support_messages s JOIN businesses b ON b.id = s.business_id
       WHERE s.flagged = 1 AND s.resolved_at IS NULL ORDER BY s.id DESC`,
    )
    .all() as (SupportMessage & { business_name: string; slug: string })[];
}

function toHistory(messages: SupportMessage[]): Anthropic.Beta.BetaMessageParam[] {
  const history: Anthropic.Beta.BetaMessageParam[] = [];
  for (const m of messages) {
    const role = m.sender === "company" ? "user" : "assistant";
    const text = m.sender === "owner" ? `[${ownerName()}, a person on our team, wrote:] ${m.body}` : m.body;
    const last = history[history.length - 1];
    if (last && last.role === role) last.content = `${last.content}\n\n${text}`;
    else history.push({ role, content: text });
  }
  while (history.length && history[0].role !== "user") history.shift();
  return history;
}

async function alertOwner(business: Business, summary: string, body: string): Promise<string> {
  const email = process.env.PLATFORM_ALERT_EMAIL;
  const mobile = toE164(process.env.PLATFORM_ALERT_PHONE ?? "");
  if (!email && !mobile) return "none";
  const link = `${(process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "")}/platform/support`;
  const msgs: Message[] = [];
  if (email) {
    msgs.push({
      kind: "owner_alert",
      channel: "email",
      to: email,
      subject: `Help needed: ${business.business_name}`,
      body: `${business.business_name} needs a person.\n\n${summary}\n\nTheir message:\n"${body}"\n\nReply here: ${link}`,
    });
  }
  if (mobile) {
    msgs.push({
      kind: "owner_alert",
      channel: "sms",
      to: mobile,
      subject: "",
      body: `Help needed: ${business.business_name}. ${summary.slice(0, 200)} Reply: ${link}`,
    });
  }
  const results = await Promise.all(msgs.map(deliver));
  if (results.some((r) => r.status === "failed")) {
    console.error("Owner alert failed:", results.map((r) => r.error).filter(Boolean).join("; "));
  }
  return results.some((r) => r.status === "sent") ? "sent" : results.every((r) => r.status === "test") ? "test" : "failed";
}

/**
 * A hire company sends a help message. Saves it, gets the AI's answer, and alerts the owner
 * if it's about a booking or money (or if the AI isn't available).
 */
export async function askSupport(
  db: DB,
  business: Business,
  text: string,
  answer: Answerer | null = aiEnabled() ? claudeAnswer : null,
): Promise<{ flagged: boolean }> {
  const body = text.trim().slice(0, MAX_MESSAGE_LENGTH);
  if (!body) return { flagged: false };
  const { lastInsertRowid } = db
    .prepare("INSERT INTO support_messages (business_id, sender, body) VALUES (?, 'company', ?)")
    .run(business.id, body);
  const messageId = Number(lastInsertRowid);

  let result: AiAnswer;
  if (!answer) {
    result = {
      reply: `Thanks, ${ownerName()} has your message and will get back to you.`,
      needs_owner: true,
      topic: "other",
      summary: "New help message (the AI assistant is switched off).",
    };
  } else {
    try {
      result = await answer(systemPrompt(business, db), toHistory(listSupport(db, business.id, 30)));
    } catch (err) {
      console.error("Support AI failed:", (err as Error).message);
      result = {
        reply: `Sorry, I couldn't answer just now, so I've passed your message to ${ownerName()}.`,
        needs_owner: true,
        topic: "other",
        summary: "The AI assistant had an error answering this.",
      };
    }
  }

  const moneyWords = MONEY_RE.test(body);
  const flagged = result.needs_owner || moneyWords || result.topic === "booking" || result.topic === "money";
  let reply = result.reply.trim() || "Thanks for your message.";
  if (flagged && !result.needs_owner) reply += `\n\nI've also let ${ownerName()} know, as this is about a booking or money.`;
  const summary = result.summary.trim() || `Message about ${moneyWords ? "money" : result.topic}.`;

  db.prepare("INSERT INTO support_messages (business_id, sender, body, topic) VALUES (?, 'ai', ?, ?)").run(business.id, reply, result.topic);
  if (flagged) {
    const alertStatus = await alertOwner(business, summary, body);
    db.prepare("UPDATE support_messages SET flagged = 1, topic = ?, summary = ?, alert_status = ? WHERE id = ?").run(
      moneyWords && result.topic !== "booking" ? "money" : result.topic,
      summary,
      alertStatus,
      messageId,
    );
  } else {
    db.prepare("UPDATE support_messages SET topic = ? WHERE id = ?").run(result.topic, messageId);
  }
  return { flagged };
}

/** The platform owner replies to a company. Marks that company's open flags as dealt with. */
export function ownerReply(db: DB, businessId: number, text: string): boolean {
  const body = text.trim().slice(0, MAX_MESSAGE_LENGTH);
  if (!body) return false;
  db.transaction(() => {
    db.prepare("INSERT INTO support_messages (business_id, sender, body) VALUES (?, 'owner', ?)").run(businessId, body);
    db.prepare(
      "UPDATE support_messages SET resolved_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE business_id = ? AND flagged = 1 AND resolved_at IS NULL",
    ).run(businessId);
  })();
  return true;
}
