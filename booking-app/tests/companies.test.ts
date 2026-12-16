import { beforeEach, describe, expect, it } from "vitest";
import { createSessionToken, hashPassword, readSessionToken, verifyPassword } from "@/lib/auth";
import { createBooking, monthAvailability, type BookingInput } from "@/lib/bookings";
import { openDb, seedDemoBusiness, type DB } from "@/lib/db";
import { confirmAndNotify, runDaily } from "@/lib/lifecycle";
import { listMessages } from "@/lib/notify";
import { findZoneForOutward, getBusinessBySlug, getProductBySlug, listBookings, listProducts } from "@/lib/store";

const NOW = new Date("2026-12-16T12:00:00Z");
let db: DB;
let a: number;
let b: number;

beforeEach(() => {
  db = openDb(":memory:", { seedDemo: false });
  a = seedDemoBusiness(db, "alpha", "Alpha Castles", "alpha-password");
  b = seedDemoBusiness(db, "bravo", "Bravo Bouncers", "bravo-password");
  db.prepare("UPDATE delivery_zones SET outward_codes = 'LS1,LS2' WHERE business_id = ?").run(b);
  db.prepare("UPDATE businesses SET email = 'bravo@example.com' WHERE id = ?").run(b);
});

function input(businessId: number, overrides: Partial<BookingInput> = {}): BookingInput {
  return {
    productId: getProductBySlug(db, businessId, "princess-castle")!.id,
    date: "2027-05-15",
    name: "Sam Parent",
    email: "sam@example.com",
    phone: "07700 900123",
    addressLine: "1 Test Street",
    postcode: businessId === a ? "S1 2HE" : "LS1 4AP",
    surface: "grass",
    siteChecks: { spaceConfirmed: true, powerWithin25m: true, flatGround: true },
    agreedTerms: true,
    signedName: "Sam Parent",
    marketingOptIn: false,
    ...overrides,
  };
}

describe("several hire companies", () => {
  it("keeps each company's products and delivery areas separate", () => {
    expect(listProducts(db, a)).toHaveLength(4);
    expect(listProducts(db, b)).toHaveLength(4);
    expect(findZoneForOutward(db, a, "LS1")).toBeUndefined();
    expect(findZoneForOutward(db, b, "LS1")?.business_id).toBe(b);
  });

  it("books the same date at two companies without one blocking the other", () => {
    expect(createBooking(db, a, input(a), "simulated", NOW).ok).toBe(true);
    expect(createBooking(db, b, input(b), "simulated", NOW).ok).toBe(true);
    const aCastle = getProductBySlug(db, a, "princess-castle")!;
    const bCastle = getProductBySlug(db, b, "princess-castle")!;
    expect(monthAvailability(db, aCastle, "2027-05", NOW).find((d) => d.date === "2027-05-15")?.available).toBe(false);
    expect(monthAvailability(db, bCastle, "2027-05", NOW).find((d) => d.date === "2027-05-15")?.available).toBe(false);
    expect(listBookings(db, a, "2027-01-01")).toHaveLength(1);
    expect(listBookings(db, b, "2027-01-01")).toHaveLength(1);
  });

  it("won't book one company's product through another company's site", () => {
    const bravoProduct = getProductBySlug(db, b, "princess-castle")!;
    expect(createBooking(db, a, input(a, { productId: bravoProduct.id }), "simulated", NOW)).toMatchObject({ ok: false });
  });

  it("uses each company's own delivery areas", () => {
    expect(createBooking(db, a, input(a, { postcode: "LS1 4AP" }), "simulated", NOW)).toMatchObject({ ok: false, field: "postcode" });
  });

  it("sends each company's messages from that company, to that company", async () => {
    const r = createBooking(db, b, input(b), "simulated", NOW);
    if (!r.ok) throw new Error(r.error);
    await confirmAndNotify(db, r.booking.ref, { amountPence: r.booking.deposit_pence });
    expect(listMessages(db, a)).toHaveLength(0);
    const msgs = listMessages(db, b);
    expect(msgs.find((m) => m.kind === "new_booking_alert")?.recipient).toBe("bravo@example.com");
    expect(msgs.find((m) => m.kind === "confirmation" && m.channel === "email")?.body).toContain("Bravo Bouncers");
    expect(msgs.find((m) => m.kind === "confirmation" && m.channel === "email")?.body).toContain("/bravo/booking/");
  });

  it("runs the daily job for every company", async () => {
    for (const id of [a, b]) {
      const r = createBooking(db, id, input(id, { date: "2026-12-18" }), "simulated", NOW);
      if (!r.ok) throw new Error(r.error);
      await confirmAndNotify(db, r.booking.ref, { amountPence: r.booking.deposit_pence });
    }
    const report = await runDaily(db, NOW);
    expect(Object.values(report.balances)).toEqual(["paid", "paid"]);
    expect(report.reminders).toHaveLength(2);
  });
});

describe("admin logins", () => {
  it("checks passwords", () => {
    const stored = getBusinessBySlug(db, "alpha")!.admin_password_hash;
    expect(verifyPassword("alpha-password", stored)).toBe(true);
    expect(verifyPassword("bravo-password", stored)).toBe(false);
    expect(hashPassword("same")).not.toBe(hashPassword("same")); // salted
  });

  it("issues logins that only work for one company and expire", () => {
    const token = createSessionToken(a, Date.now());
    expect(readSessionToken(token)).toBe(a);
    expect(readSessionToken(token.replace(/^\d+/, String(b)))).toBeNull(); // tampered
    expect(readSessionToken(token, Date.now() + 15 * 86_400_000)).toBeNull(); // expired
    expect(readSessionToken(undefined)).toBeNull();
  });
});
