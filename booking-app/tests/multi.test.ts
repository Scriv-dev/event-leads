import { beforeEach, describe, expect, it } from "vitest";
import { bookedCount, createBooking, monthAvailability, productsFree, type BookingInput } from "@/lib/bookings";
import { openDb, seedDemoBusiness, type DB } from "@/lib/db";
import { confirmAndNotify } from "@/lib/lifecycle";
import { listMessages } from "@/lib/notify";
import { getProductBySlug, listBookingItems, listBookings } from "@/lib/store";

const NOW = new Date("2026-12-16T12:00:00Z");
const DATE = "2027-03-06";
let db: DB;
let a: number;
let b: number;
const id = (biz: number, slug: string) => getProductBySlug(db, biz, slug)!.id;

beforeEach(() => {
  db = openDb(":memory:", { seedDemo: false });
  a = seedDemoBusiness(db, "alpha", "Alpha Castles", "alpha-password");
  b = seedDemoBusiness(db, "bravo", "Bravo Bouncers", "bravo-password");
});

function input(over: Partial<BookingInput> = {}): BookingInput {
  return {
    productId: id(a, "princess-castle"),
    date: DATE,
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
    ...over,
  };
}

describe("several inflatables in one booking", () => {
  it("charges for each inflatable with one delivery charge", () => {
    const r = createBooking(db, a, input({ moreProductIds: [id(a, "toddler-soft-play"), id(a, "superhero-castle")] }), "simulated", NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.booking.total_pence).toBe(7500 + 6000 + 7500 + 1500);
    expect(listBookingItems(db, r.booking.id).map((i) => i.name)).toEqual(["Superhero Castle", "Toddler Soft Play Set"]);
    expect(listBookings(db, a, "2027-01-01")[0].product_name).toBe("Princess Castle + Superhero Castle + Toddler Soft Play Set");
  });

  it("counts added inflatables as booked, so nobody else can book them that day", () => {
    // Assault course: they own 1. Added to a princess castle booking...
    const course = id(a, "assault-course");
    createBooking(db, a, input({ date: "2027-01-09", moreProductIds: [course] }), "simulated", NOW);
    expect(bookedCount(db, course, "2027-01-09", NOW)).toBe(1);
    expect(productsFree(db, a, "2027-01-09", NOW)[course]).toBe(false);
    expect(monthAvailability(db, getProductBySlug(db, a, "assault-course")!, "2027-01", NOW).find((d) => d.date === "2027-01-09")?.reason).toBe("booked");
    // ...so it can't be booked on its own...
    const alone = createBooking(db, a, input({ productId: course, date: "2027-01-09" }), "simulated", NOW);
    expect(alone.ok).toBe(false);
    // ...or added to another booking.
    const addedAgain = createBooking(db, a, input({ productId: id(a, "toddler-soft-play"), date: "2027-01-09", moreProductIds: [course] }), "simulated", NOW);
    expect(addedAgain.ok).toBe(false);
    if (!addedAgain.ok) expect(addedAgain.field).toBe("more");
  });

  it("refuses inflatables whose safety test has run out, other companies' and indoor mismatches", () => {
    // Assault course test expires 2027-01-15
    const late = createBooking(db, a, input({ date: "2027-02-06", moreProductIds: [id(a, "assault-course")] }), "simulated", NOW);
    expect(late.ok).toBe(false);
    expect(createBooking(db, a, input({ moreProductIds: [id(b, "toddler-soft-play")] }), "simulated", NOW).ok).toBe(false);
    const indoor = createBooking(db, a, input({ date: "2027-01-09", surface: "indoor", moreProductIds: [id(a, "assault-course")] }), "simulated", NOW);
    expect(indoor.ok).toBe(false);
  });

  it("ignores the main inflatable being added twice", () => {
    const r = createBooking(db, a, input({ moreProductIds: [id(a, "princess-castle")] }), "simulated", NOW);
    expect(r.ok && r.booking.total_pence).toBe(9000);
  });

  it("names every inflatable in the customer's emails", async () => {
    const r = createBooking(db, a, input({ moreProductIds: [id(a, "toddler-soft-play")] }), "simulated", NOW);
    if (!r.ok) throw new Error(r.error);
    await confirmAndNotify(db, r.booking.ref, { amountPence: r.booking.deposit_pence });
    const email = listMessages(db, a).find((m) => m.kind === "confirmation" && m.channel === "email")!;
    expect(email.subject).toContain("Princess Castle and Toddler Soft Play Set");
    expect(email.body).toContain("Inflatables: Princess Castle, Toddler Soft Play Set");
  });
});
