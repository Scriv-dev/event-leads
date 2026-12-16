import { describe, expect, it, beforeEach } from "vitest";
import { openDb, type DB } from "@/lib/db";
import { parsePostcode } from "@/lib/postcode";
import { depositFor, quote, vatIncluded } from "@/lib/pricing";
import { getProductBySlug, getBusinessBySlug, findZoneForOutward, type Business } from "@/lib/store";
import {
  bookedCount,
  checkDate,
  confirmBooking,
  createBooking,
  monthAvailability,
  type BookingInput,
} from "@/lib/bookings";

const NOW = new Date("2026-12-16T12:00:00Z");

let db: DB;
let biz: Business;
beforeEach(() => {
  process.env.ADMIN_PASSWORD = "test-password";
  db = openDb(":memory:");
  biz = getBusinessBySlug(db, "demo")!;
});

function input(overrides: Partial<BookingInput> = {}): BookingInput {
  const p = getProductBySlug(db, biz.id, "princess-castle")!;
  return {
    productId: p.id,
    date: "2027-05-15",
    name: "Sam Parent",
    email: "sam@example.com",
    phone: "07700 900123",
    addressLine: "1 Test Street",
    postcode: "S66 8AB",
    surface: "grass",
    siteChecks: { spaceConfirmed: true, powerWithin25m: true, flatGround: true },
    agreedTerms: true,
    signedName: "Sam Parent",
    marketingOptIn: false,
    ...overrides,
  };
}

describe("postcodes", () => {
  it("parses full postcodes with or without a space", () => {
    expect(parsePostcode("s668ab")).toEqual({ full: "S66 8AB", outward: "S66", inward: "8AB" });
    expect(parsePostcode(" S1 2HE ")).toEqual({ full: "S1 2HE", outward: "S1", inward: "2HE" });
    expect(parsePostcode("SW1A 1AA")?.outward).toBe("SW1A");
  });
  it("accepts an outward code on its own", () => {
    expect(parsePostcode("s66")).toEqual({ full: "S66", outward: "S66", inward: null });
  });
  it("rejects nonsense", () => {
    expect(parsePostcode("hello")).toBeNull();
    expect(parsePostcode("12345")).toBeNull();
  });
});

describe("pricing", () => {
  it("includes delivery and VAT in the price shown", () => {
    const settings = biz;
    const p = getProductBySlug(db, biz.id, "assault-course")!; // £150
    const zone = findZoneForOutward(db, biz.id, "S66"); // £15 delivery
    const q = quote(p, zone, settings);
    expect(q).toMatchObject({ ok: true, itemsPence: 15000, deliveryPence: 1500, totalPence: 16500 });
    if (q.ok) {
      expect(q.vatPence).toBe(2750); // 1/6 of £165
      expect(q.depositPence + q.balancePence).toBe(q.totalPence);
    }
  });
  it("refuses areas we don't deliver to, and orders under the area minimum", () => {
    const settings = biz;
    const soft = getProductBySlug(db, biz.id, "toddler-soft-play")!; // £60
    expect(quote(soft, findZoneForOutward(db, biz.id, "LS1"), settings)).toEqual({ ok: false, reason: "no_zone" });
    expect(quote(soft, findZoneForOutward(db, biz.id, "S66"), settings)).toMatchObject({ ok: false, reason: "below_minimum" });
  });
  it("works out deposits with a minimum and never more than the total", () => {
    expect(depositFor(10000, { deposit_percent: 25, deposit_min_pence: 2500 })).toBe(2500);
    expect(depositFor(20000, { deposit_percent: 25, deposit_min_pence: 2500 })).toBe(5000);
    expect(depositFor(1000, { deposit_percent: 25, deposit_min_pence: 2500 })).toBe(1000);
  });
  it("shows no VAT for firms that aren't VAT registered", () => {
    expect(vatIncluded(12000, { vat_registered: 0, vat_rate_percent: 20 })).toBe(0);
  });
});

describe("dates", () => {
  it("explains why a date can't be booked", () => {
    expect(checkDate("2026-12-16", NOW)).toBe("past");
    expect(checkDate("2030-01-01", NOW)).toBe("too_far");
    expect(checkDate("2027-02-30", NOW)).toBe("invalid");
    expect(checkDate("nope", NOW)).toBe("invalid");
    expect(checkDate("2026-12-17", NOW)).toBeNull();
  });
});

describe("bookings", () => {
  it("never double-books the last one on a date", () => {
    const first = createBooking(db, biz.id, input(), "simulated", NOW);
    expect(first.ok).toBe(true);
    const second = createBooking(db, biz.id, input({ email: "other@example.com" }), "simulated", NOW);
    expect(second).toMatchObject({ ok: false, field: "date" });
  });

  it("allows as many bookings as there are units", () => {
    const hero = getProductBySlug(db, biz.id, "superhero-castle")!; // quantity 2
    expect(createBooking(db, biz.id, input({ productId: hero.id, date: "2027-03-06" }), "simulated", NOW).ok).toBe(true);
    expect(createBooking(db, biz.id, input({ productId: hero.id, date: "2027-03-06" }), "simulated", NOW).ok).toBe(true);
    expect(createBooking(db, biz.id, input({ productId: hero.id, date: "2027-03-06" }), "simulated", NOW).ok).toBe(false);
  });

  it("frees the date when an unpaid hold runs out", () => {
    const r = createBooking(db, biz.id, input(), "simulated", NOW);
    expect(r.ok).toBe(true);
    const later = new Date(NOW.getTime() + 31 * 60_000);
    expect(bookedCount(db, getProductBySlug(db, biz.id, "princess-castle")!.id, "2027-05-15", later)).toBe(0);
    expect(createBooking(db, biz.id, input(), "simulated", later).ok).toBe(true);
  });

  it("keeps the date once the deposit is paid", () => {
    const r = createBooking(db, biz.id, input(), "simulated", NOW);
    if (!r.ok) throw new Error(r.error);
    confirmBooking(db, r.booking.ref, { amountPence: r.booking.deposit_pence });
    const later = new Date(NOW.getTime() + 24 * 3600_000);
    expect(createBooking(db, biz.id, input(), "simulated", later).ok).toBe(false);
  });

  it("stores the all-in price on the booking", () => {
    const r = createBooking(db, biz.id, input(), "simulated", NOW);
    if (!r.ok) throw new Error(r.error);
    expect(r.booking).toMatchObject({ items_pence: 7500, delivery_pence: 1500, total_pence: 9000, postcode: "S66 8AB" });
  });

  it("won't book an inflatable past its safety test expiry", () => {
    const p = getProductBySlug(db, biz.id, "assault-course")!; // PIPA expiry 2027-01-15
    expect(createBooking(db, biz.id, input({ productId: p.id, date: "2027-02-01" }), "simulated", NOW)).toMatchObject({ ok: false });
    const days = monthAvailability(db, p, "2027-01", NOW);
    expect(days.find((d) => d.date === "2027-01-14")?.available).toBe(true);
    expect(days.find((d) => d.date === "2027-01-16")?.reason).toBe("safety");
  });

  it("checks the hire agreement is filled in and signed", () => {
    expect(createBooking(db, biz.id, input({ agreedTerms: false }), "simulated", NOW)).toMatchObject({ ok: false, field: "agreedTerms" });
    expect(createBooking(db, biz.id, input({ signedName: "Someone Else" }), "simulated", NOW)).toMatchObject({ ok: false, field: "signedName" });
    expect(createBooking(db, biz.id, input({ postcode: "S66" }), "simulated", NOW)).toMatchObject({ ok: false, field: "postcode" });
    expect(createBooking(db, biz.id, input({ postcode: "LS1 1AA" }), "simulated", NOW)).toMatchObject({ ok: false, field: "postcode" });
  });

  it("greys out booked dates in the calendar", () => {
    createBooking(db, biz.id, input(), "simulated", NOW);
    const p = getProductBySlug(db, biz.id, "princess-castle")!;
    const day = monthAvailability(db, p, "2027-05", NOW).find((d) => d.date === "2027-05-15");
    expect(day).toEqual({ date: "2027-05-15", available: false, reason: "booked" });
  });
});
