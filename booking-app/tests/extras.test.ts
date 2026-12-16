import { beforeEach, describe, expect, it } from "vitest";
import { createBooking, confirmBooking, extrasLeft, type BookingInput } from "@/lib/bookings";
import { openDb, seedDemoBusiness, type DB } from "@/lib/db";
import { quote } from "@/lib/pricing";
import { getBusiness, getProductBySlug, listBookingExtras, listBundles, listExtras } from "@/lib/store";

const NOW = new Date("2026-12-16T12:00:00Z");
let db: DB;
let a: number;
let b: number;

beforeEach(() => {
  db = openDb(":memory:", { seedDemo: false });
  a = seedDemoBusiness(db, "alpha", "Alpha Castles", "alpha-password");
  b = seedDemoBusiness(db, "bravo", "Bravo Bouncers", "bravo-password");
});

const extra = (biz: number, name: string) => listExtras(db, biz).find((e) => e.name === name)!;

function input(biz: number, over: Partial<BookingInput> = {}): BookingInput {
  return {
    productId: getProductBySlug(db, biz, "superhero-castle")!.id,
    date: "2027-03-06",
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

describe("pricing with extras", () => {
  const settings = { vat_registered: 1, vat_rate_percent: 20, deposit_percent: 25, deposit_min_pence: 2500 };
  it("adds extras, takes off the package saving, then adds delivery", () => {
    const q = quote({ price_pence: 7500 }, { charge_pence: 1500, min_order_pence: 0 }, settings, {
      extras: [{ unitPence: 3000, qty: 1 }, { unitPence: 250, qty: 10 }],
      discountPence: 1000,
    });
    expect(q.ok && [q.itemsPence, q.extrasPence, q.discountPence, q.totalPence]).toEqual([13000, 5500, 1000, 13500]);
  });
  it("lets extras bring an order up to the area's minimum", () => {
    const zone = { charge_pence: 1500, min_order_pence: 8000 };
    expect(quote({ price_pence: 7500 }, zone, settings).ok).toBe(false);
    expect(quote({ price_pence: 7500 }, zone, settings, { extras: [{ unitPence: 1000, qty: 1 }] }).ok).toBe(true);
  });
});

describe("booking extras", () => {
  it("saves extras on the booking at today's price and charges for them", () => {
    const popcorn = extra(a, "Popcorn machine");
    const bags = extra(a, "Party bags");
    const r = createBooking(db, a, input(a, { extras: [{ extraId: popcorn.id, qty: 1 }, { extraId: bags.id, qty: 10 }] }), "simulated", NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.booking.total_pence).toBe(7500 + 3000 + 2500 + 1500);
    expect(listBookingExtras(db, r.booking.id).map((e) => [e.name, e.qty, e.unit_pence])).toEqual([
      ["Party bags", 10, 250],
      ["Popcorn machine", 1, 3000],
    ]);
  });

  it("never books more of an extra than the company owns on one day", () => {
    const popcorn = extra(a, "Popcorn machine"); // they own 1
    const first = createBooking(db, a, input(a, { extras: [{ extraId: popcorn.id, qty: 1 }] }), "simulated", NOW);
    expect(first.ok).toBe(true);
    expect(extrasLeft(db, a, "2027-03-06", NOW)[popcorn.id]).toBe(0);
    const second = createBooking(db, a, input(a, { extras: [{ extraId: popcorn.id, qty: 1 }] }), "simulated", NOW);
    expect(second.ok).toBe(false);
    if (!second.ok) expect([second.field, second.error]).toEqual(["extras", expect.stringContaining("popcorn machine is fully booked")]);
    // Another day is fine, and unlimited extras are never "sold out".
    expect(extrasLeft(db, a, "2027-03-07", NOW)[popcorn.id]).toBe(1);
    expect(extrasLeft(db, a, "2027-03-06", NOW)[extra(a, "Party bags").id]).toBeNull();
  });

  it("frees an extra when an unpaid hold runs out", () => {
    const popcorn = extra(a, "Popcorn machine");
    createBooking(db, a, input(a, { extras: [{ extraId: popcorn.id, qty: 1 }] }), "simulated", NOW);
    const later = new Date(NOW.getTime() + 31 * 60_000);
    expect(extrasLeft(db, a, "2027-03-06", later)[popcorn.id]).toBe(1);
  });

  it("refuses too many per booking, other companies' extras and switched-off extras", () => {
    const bags = extra(a, "Party bags"); // up to 30
    expect(createBooking(db, a, input(a, { extras: [{ extraId: bags.id, qty: 31 }] }), "simulated", NOW).ok).toBe(false);
    expect(createBooking(db, a, input(a, { extras: [{ extraId: extra(b, "Popcorn machine").id, qty: 1 }] }), "simulated", NOW).ok).toBe(false);
    db.prepare("UPDATE extras SET active = 0 WHERE id = ?").run(extra(a, "Safety crash mats").id);
    const mats = listExtras(db, a, { includeInactive: true }).find((e) => e.name === "Safety crash mats")!;
    expect(createBooking(db, a, input(a, { extras: [{ extraId: mats.id, qty: 1 }] }), "simulated", NOW).ok).toBe(false);
  });
});

describe("packages", () => {
  const princess = () => getProductBySlug(db, a, "princess-castle")!;
  const pkg = () => listBundles(db, a)[0];

  it("adds the package's extras and its saving", () => {
    const r = createBooking(db, a, input(a, { productId: princess().id, date: "2027-05-15", bundleId: pkg().id }), "simulated", NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    // castle 75 + ball pit 25 + popcorn 30 - saving 10 + delivery 15
    expect([r.booking.total_pence, r.booking.discount_pence, r.booking.bundle_id]).toEqual([13500, 1000, pkg().id]);
    expect(listBookingExtras(db, r.booking.id).map((e) => e.name).sort()).toEqual(["Ball pit", "Popcorn machine"]);
    expect(getBusiness(db, a)).toBeTruthy();
  });

  it("only works with the inflatable it was made for", () => {
    const r = createBooking(db, a, input(a, { bundleId: pkg().id }), "simulated", NOW); // superhero castle
    expect(r.ok).toBe(false);
  });

  it("isn't bookable when one of its extras is switched off", () => {
    db.prepare("UPDATE extras SET active = 0 WHERE id = ?").run(extra(a, "Ball pit").id);
    const r = createBooking(db, a, input(a, { productId: princess().id, date: "2027-05-15", bundleId: pkg().id }), "simulated", NOW);
    expect(r.ok).toBe(false);
  });

  it("checks extras stock for packages too", () => {
    const popcorn = extra(a, "Popcorn machine");
    const first = createBooking(db, a, input(a, { productId: getProductBySlug(db, a, "toddler-soft-play")!.id, date: "2027-05-15", extras: [{ extraId: popcorn.id, qty: 1 }] }), "simulated", NOW);
    expect(first.ok).toBe(true);
    if (first.ok) confirmBooking(db, first.booking.ref, { amountPence: first.booking.deposit_pence });
    const r = createBooking(db, a, input(a, { productId: princess().id, date: "2027-05-15", bundleId: pkg().id }), "simulated", NOW);
    expect(r.ok).toBe(false);
  });
});
