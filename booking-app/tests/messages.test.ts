import { beforeEach, describe, expect, it } from "vitest";
import { createBooking, type BookingInput } from "@/lib/bookings";
import { openDb, type DB } from "@/lib/db";
import { confirmAndNotify, runDaily, takeBalance } from "@/lib/lifecycle";
import { listMessages, toE164 } from "@/lib/notify";
import { getBookingByRef, getBusinessBySlug, getProductBySlug } from "@/lib/store";

const NOW = new Date("2026-12-16T12:00:00Z");
let db: DB;
let bizId: number;

beforeEach(() => {
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.RESEND_API_KEY;
  delete process.env.TWILIO_ACCOUNT_SID;
  process.env.ADMIN_PASSWORD = "test-password";
  db = openDb(":memory:");
  bizId = getBusinessBySlug(db, "demo")!.id;
});

function book(date: string, phone = "07700 900123") {
  const input: BookingInput = {
    productId: getProductBySlug(db, bizId, "princess-castle")!.id,
    date,
    name: "Sam Parent",
    email: "sam@example.com",
    phone,
    addressLine: "1 Test Street",
    postcode: "S1 2HE",
    surface: "grass",
    siteChecks: { spaceConfirmed: true, powerWithin25m: true, flatGround: true },
    agreedTerms: true,
    signedName: "Sam Parent",
    marketingOptIn: false,
  };
  const r = createBooking(db, bizId, input, "simulated", NOW);
  if (!r.ok) throw new Error(r.error);
  return r.booking;
}

describe("phone numbers", () => {
  it("turns UK mobiles into the format texts need", () => {
    expect(toE164("07700 900123")).toBe("+447700900123");
    expect(toE164("+44 7700 900123")).toBe("+447700900123");
    expect(toE164("0114 000 0000")).toBeNull(); // landline: no text
  });
});

describe("booking messages", () => {
  it("sends the confirmation email, text and hire company alert once", async () => {
    const b = book("2027-01-20");
    await confirmAndNotify(db, b.ref, { amountPence: b.deposit_pence });
    await confirmAndNotify(db, b.ref, { amountPence: b.deposit_pence }); // e.g. webhook and return page both fire
    const msgs = listMessages(db, bizId);
    expect(msgs.map((m) => `${m.kind}/${m.channel}/${m.recipient}`).sort()).toEqual([
      "confirmation/email/sam@example.com",
      "confirmation/sms/+447700900123",
      "new_booking_alert/email/bookings@example.com",
    ]);
    expect(msgs.every((m) => m.status === "test")).toBe(true);
    const email = msgs.find((m) => m.kind === "confirmation" && m.channel === "email")!;
    expect(email.body).toContain("Total: £75");
    expect(email.body).toContain("Balance: £50");
  });

  it("skips the text when there's no mobile number", async () => {
    const b = book("2027-01-20", "0114 000 0000");
    await confirmAndNotify(db, b.ref, { amountPence: b.deposit_pence });
    expect(listMessages(db, bizId).some((m) => m.channel === "sms")).toBe(false);
  });

  it("sends a receipt when the balance is taken", async () => {
    const b = book("2027-01-20");
    await confirmAndNotify(db, b.ref, { amountPence: b.deposit_pence });
    expect(await takeBalance(db, b.ref)).toBe("paid");
    expect(await takeBalance(db, b.ref)).toBe("nothing_due");
    expect(listMessages(db, bizId).filter((m) => m.kind === "balance_paid")).toHaveLength(1);
  });
});

describe("daily job", () => {
  it("takes balances that are due and reminds customers two days before, once", async () => {
    const soon = book("2026-12-18"); // in 2 days: balance due (7 days) and reminder due
    const later = book("2027-02-20"); // not due yet
    for (const b of [soon, later]) await confirmAndNotify(db, b.ref, { amountPence: b.deposit_pence });

    const first = await runDaily(db, NOW);
    expect(first.balances).toEqual({ [soon.ref]: "paid" });
    expect(first.reminders).toEqual([soon.ref]);
    expect(getBookingByRef(db, soon.ref)!.paid_pence).toBe(soon.total_pence);
    expect(getBookingByRef(db, later.ref)!.paid_pence).toBe(later.deposit_pence);

    const second = await runDaily(db, NOW);
    expect(second).toEqual({ balances: {}, reminders: [] });
    expect(listMessages(db, bizId).filter((m) => m.kind === "reminder")).toHaveLength(2); // one email, one text
  });
});
