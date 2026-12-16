"use client";

import { useEffect, useMemo, useState } from "react";
import { formatGBP } from "@/lib/money";
import { quote } from "@/lib/pricing";

type Day = { date: string; available: boolean; reason?: string };
export type FormExtra = { id: number; name: string; description: string; pricePence: number; maxPerBooking: number };
export type FormBundle = { id: number; name: string; description: string; discountPence: number; extras: { extraId: number; qty: number }[] };
/** An inflatable that can be added to the booking. isMain = more copies of the one being booked. */
export type FormOtherProduct = { id: number; name: string; pricePence: number; sizeText: string; owned: number; isMain?: boolean };
export type PricingInputs = {
  productPence: number;
  zone: { charge_pence: number; min_order_pence: number };
  settings: { vat_registered: number; vat_rate_percent: number; deposit_percent: number; deposit_min_pence: number };
};

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function shiftMonth(key: string, by: number) {
  const [y, m] = key.split("-").map(Number);
  return monthKey(new Date(y, m - 1 + by, 1));
}
function prettyDate(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export function BookingForm(props: {
  base: string;
  product: { id: number; slug: string; name: string; indoorOk: boolean };
  postcode: string;
  hasFullPostcode: boolean;
  pricing: PricingInputs;
  extras: FormExtra[];
  bundles: FormBundle[];
  others: FormOtherProduct[];
  vatRegistered: boolean;
  balanceDueDays: number;
  stripeOn: boolean;
}) {
  const { product, pricing } = props;
  const [bundleId, setBundleId] = useState<number | null>(null);
  const [qty, setQty] = useState<Record<number, number>>({});
  const [left, setLeft] = useState<Record<number, number | null>>({});
  const [more, setMore] = useState<Record<number, number>>({});
  const [prodLeft, setProductsLeft] = useState<Record<number, number>>({});
  const added = props.others.filter((o) => (more[o.id] ?? 0) > 0);
  /** Most of this inflatable that can be added: what's free that day (or owned), less the one being booked. */
  const maxFor = (o: FormOtherProduct) => Math.max(0, (date !== null && prodLeft[o.id] !== undefined ? prodLeft[o.id] : o.owned) - (o.isMain ? 1 : 0));
  const bundle = props.bundles.find((b) => b.id === bundleId) ?? null;
  const inBundle = (extraId: number) => bundle?.extras.find((i) => i.extraId === extraId)?.qty ?? 0;
  const chosenQty = (extraId: number) => Math.max(qty[extraId] ?? 0, inBundle(extraId));
  const picked = props.extras.filter((e) => chosenQty(e.id) > 0);
  const q = quote({ price_pence: pricing.productPence }, pricing.zone, pricing.settings, {
    extras: [
      ...added.map((o) => ({ unitPence: o.pricePence, qty: more[o.id] })),
      ...picked.map((e) => ({ unitPence: e.pricePence, qty: chosenQty(e.id) })),
    ],
    discountPence: bundle?.discountPence ?? 0,
  });
  const [month, setMonth] = useState(() => monthKey(new Date()));
  const [days, setDays] = useState<Day[] | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let live = true;
    setDays(null);
    fetch(`${props.base}/api/availability?product=${product.id}&month=${month}`)
      .then((r) => r.json())
      .then((d) => live && setDays(d.days))
      .catch(() => live && setDays([]));
    return () => {
      live = false;
    };
  }, [month, product.id, refresh, props.base]);

  useEffect(() => {
    if (!date || (props.extras.length === 0 && props.others.length === 0)) return;
    let live = true;
    fetch(`${props.base}/api/availability?date=${date}`)
      .then((r) => r.json())
      .then((d) => {
        if (!live) return;
        setLeft(d.extrasLeft ?? {});
        setProductsLeft(d.productsLeft ?? {});
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [date, props.base, props.extras.length, props.others.length, refresh]);

  const otherTaken = (o: FormOtherProduct) => date !== null && (more[o.id] ?? 0) > maxFor(o);

  const soldOut = (e: FormExtra) => date !== null && left[e.id] !== undefined && left[e.id] !== null && (left[e.id] as number) < Math.max(1, chosenQty(e.id));

  const leadingBlanks = useMemo(() => {
    const [y, m] = month.split("-").map(Number);
    return (new Date(y, m - 1, 1).getDay() + 6) % 7; // Monday first
  }, [month]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!date) {
      setError({ message: "Please choose a date from the calendar.", field: "date" });
      return;
    }
    const f = new FormData(e.currentTarget);
    setSubmitting(true);
    try {
      const res = await fetch(`${props.base}/api/bookings`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          date,
          name: f.get("name"),
          email: f.get("email"),
          phone: f.get("phone"),
          addressLine: f.get("addressLine"),
          postcode: f.get("postcode"),
          surface: f.get("surface"),
          siteChecks: {
            spaceConfirmed: f.get("spaceConfirmed") === "on",
            powerWithin25m: f.get("powerWithin25m") === "on",
            flatGround: f.get("flatGround") === "on",
          },
          agreedTerms: f.get("agreedTerms") === "on",
          signedName: f.get("signedName"),
          marketingOptIn: f.get("marketingOptIn") === "on",
          extras: picked.map((e) => ({ extraId: e.id, qty: chosenQty(e.id) })),
          moreItems: added.map((o) => ({ productId: o.id, qty: more[o.id] })),
          bundleId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError({ message: data.error ?? "Something went wrong. Please try again.", field: data.field });
        if (data.field === "date" || data.field === "extras" || data.field === "more") {
          if (data.field === "date") setDate(null);
          setRefresh((n) => n + 1); // someone may have just booked it: reload the calendar
        }
        return;
      }
      window.location.href = data.redirect;
    } catch {
      setError({ message: "We couldn't reach the server. Check your connection and try again." });
    } finally {
      setSubmitting(false);
    }
  }

  const fieldError = (name: string) =>
    error?.field === name ? (
      <span className="hint" style={{ color: "var(--error)" }} role="alert">
        {error.message}
      </span>
    ) : null;

  return (
    <div className="layout-2">
      <form onSubmit={onSubmit} noValidate>
        <section className="card calendar" aria-labelledby="cal-title">
          <div className="cal-head">
            <button type="button" className="btn btn-secondary btn-small" onClick={() => setMonth(shiftMonth(month, -1))}>
              <span aria-hidden>←</span> <span className="sr-only">Previous month</span>
            </button>
            <h2 id="cal-title" style={{ margin: 0 }}>
              {new Date(`${month}-01T12:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
            </h2>
            <button type="button" className="btn btn-secondary btn-small" onClick={() => setMonth(shiftMonth(month, 1))}>
              <span aria-hidden>→</span> <span className="sr-only">Next month</span>
            </button>
          </div>
          <div className="cal-grid" role="group" aria-label="Choose a date">
            {DOW.map((d) => (
              <div key={d} className="cal-dow" aria-hidden>
                {d}
              </div>
            ))}
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <span key={`b${i}`} className="day empty" />
            ))}
            {days === null
              ? null
              : days.map((d) => (
                  <button
                    key={d.date}
                    type="button"
                    className={`day ${d.available ? "available" : ""} ${date === d.date ? "selected" : ""}`}
                    disabled={!d.available}
                    aria-pressed={date === d.date}
                    aria-label={`${prettyDate(d.date)}${d.available ? "" : d.reason === "booked" ? ", already booked" : ", not available"}`}
                    onClick={() => setDate(d.date)}
                  >
                    {Number(d.date.slice(8))}
                  </button>
                ))}
          </div>
          <p className="legend">{days === null ? "Loading availability…" : "Crossed-out dates are already booked or unavailable."}</p>
          {fieldError("date")}
          {date && <p className="notice notice-ok">{prettyDate(date)} is available.</p>}
        </section>

        {props.others.length > 0 && (
          <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="more-title">
            <h2 id="more-title">Add another inflatable</h2>
            <p className="hint">Delivered and set up on the same day, for one delivery charge.</p>
            {props.others.map((o) => {
              const n = more[o.id] ?? 0;
              const max = maxFor(o);
              const none = date !== null && max === 0;
              return (
                <div key={o.id} className="extra-row">
                  <label className="check" style={{ flex: 1 }}>
                    <input
                      type="checkbox"
                      checked={n > 0}
                      disabled={none && n === 0}
                      onChange={(ev) => setMore({ ...more, [o.id]: ev.target.checked ? 1 : 0 })}
                    />
                    <span>
                      {o.isMain ? `Another ${o.name}` : o.name} <strong>{formatGBP(o.pricePence)}</strong>
                      {o.isMain && <span className="hint"> each</span>}
                      {none && <span className="badge badge-error"> {o.isMain ? "no more free that day" : "booked that day"}</span>}
                      {otherTaken(o) && !none && <span className="badge badge-error"> only {max} free that day</span>}
                      {o.sizeText && (
                        <>
                          <br />
                          <span className="hint">{o.sizeText}</span>
                        </>
                      )}
                    </span>
                  </label>
                  {n > 0 && Math.max(max, o.owned - (o.isMain ? 1 : 0)) > 1 && (
                    <label className="hint">
                      How many{" "}
                      <input
                        type="number"
                        min={1}
                        max={Math.max(1, date !== null ? max : o.owned - (o.isMain ? 1 : 0))}
                        value={n}
                        style={{ width: "4.5rem" }}
                        onChange={(ev) => setMore({ ...more, [o.id]: Math.max(1, Math.min(o.owned, Number(ev.target.value) || 1)) })}
                      />
                    </label>
                  )}
                </div>
              );
            })}
            {fieldError("more")}
          </section>
        )}

        {(props.bundles.length > 0 || props.extras.length > 0) && (
          <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="extras-title">
            <h2 id="extras-title">Packages and extras</h2>
            {props.bundles.length > 0 && (
              <fieldset className="packages">
                <legend className="sr-only">Package</legend>
                <label className="check">
                  <input type="radio" name="bundle" checked={bundleId === null} onChange={() => setBundleId(null)} />
                  <span>Just the {product.name}</span>
                </label>
                {props.bundles.map((b) => (
                  <label key={b.id} className="check">
                    <input type="radio" name="bundle" checked={bundleId === b.id} onChange={() => setBundleId(b.id)} />
                    <span>
                      <strong>{b.name}</strong> <span className="badge badge-ok">save {formatGBP(b.discountPence)}</span>
                      <br />
                      <span className="hint">{b.description}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
            {props.extras.map((e) => {
              const included = inBundle(e.id) > 0;
              const out = soldOut(e);
              return (
                <div key={e.id} className="extra-row">
                  <label className="check" style={{ flex: 1 }}>
                    <input
                      type="checkbox"
                      checked={chosenQty(e.id) > 0}
                      disabled={included || (out && chosenQty(e.id) === 0)}
                      onChange={(ev) => setQty({ ...qty, [e.id]: ev.target.checked ? 1 : 0 })}
                    />
                    <span>
                      {e.name} <strong>{formatGBP(e.pricePence)}</strong>
                      {e.maxPerBooking > 1 && <span className="hint"> each</span>}
                      {included && <span className="badge badge-ok"> in your package</span>}
                      {out && <span className="badge badge-error"> fully booked that day</span>}
                      <br />
                      <span className="hint">{e.description}</span>
                    </span>
                  </label>
                  {e.maxPerBooking > 1 && chosenQty(e.id) > 0 && !included && (
                    <label className="hint">
                      How many{" "}
                      <input
                        type="number"
                        min={1}
                        max={e.maxPerBooking}
                        value={qty[e.id] ?? 1}
                        style={{ width: "4.5rem" }}
                        onChange={(ev) => setQty({ ...qty, [e.id]: Math.min(e.maxPerBooking, Math.max(1, Number(ev.target.value) || 1)) })}
                      />
                    </label>
                  )}
                </div>
              );
            })}
            {fieldError("extras")}
          </section>
        )}

        <section className="card" style={{ marginTop: "1rem" }}>
          <h2>Your details</h2>
          <div className="field">
            <label htmlFor="name">Full name</label>
            <input id="name" name="name" type="text" autoComplete="name" required />
            {fieldError("name")}
          </div>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" required />
            {fieldError("email")}
          </div>
          <div className="field">
            <label htmlFor="phone">Mobile number</label>
            <input id="phone" name="phone" type="tel" autoComplete="tel" required />
            {fieldError("phone")}
          </div>
          <div className="field">
            <label htmlFor="addressLine">Party address</label>
            <input id="addressLine" name="addressLine" type="text" autoComplete="street-address" required />
            {fieldError("addressLine")}
          </div>
          <div className="field">
            <label htmlFor="postcode">
              Postcode <span className="hint">(prices are for this postcode)</span>
            </label>
            <input
              id="postcode"
              name="postcode"
              type="text"
              autoComplete="postal-code"
              defaultValue={props.hasFullPostcode ? props.postcode : ""}
              placeholder={props.hasFullPostcode ? undefined : `${props.postcode} ...`}
              required
            />
            {fieldError("postcode")}
          </div>
        </section>

        <section className="card" style={{ marginTop: "1rem" }}>
          <h2>Where it will go</h2>
          <div className="field">
            <label htmlFor="surface">Surface</label>
            <select id="surface" name="surface" defaultValue="" required>
              <option value="" disabled>
                Choose one
              </option>
              <option value="grass">Grass (we peg it down)</option>
              <option value="hard_standing">Hard ground, e.g. patio or tarmac (we use weights)</option>
              {product.indoorOk && <option value="indoor">Indoors, e.g. a hall</option>}
            </select>
            {fieldError("surface")}
          </div>
          <label className="check">
            <input type="checkbox" name="spaceConfirmed" />
            <span>There&apos;s enough space, with about 1.5 metres clear around it and nothing overhead.</span>
          </label>
          {fieldError("spaceConfirmed")}
          <label className="check">
            <input type="checkbox" name="powerWithin25m" />
            <span>There&apos;s a normal power socket within 25 metres for the blower.</span>
          </label>
          {fieldError("powerWithin25m")}
          <label className="check">
            <input type="checkbox" name="flatGround" />
            <span>The ground is reasonably flat. <span className="hint">(Not sure? Leave unticked and we&apos;ll check with you.)</span></span>
          </label>
        </section>

        <section className="card" style={{ marginTop: "1rem" }}>
          <h2>Hire agreement</h2>
          <label className="check">
            <input type="checkbox" name="agreedTerms" />
            <span>
              I&apos;ve read and agree to the{" "}
              <a href={`${props.base}/terms`} target="_blank" rel="noreferrer">
                hire terms
              </a>
              , including adult supervision at all times and not using it in high winds.
            </span>
          </label>
          {fieldError("agreedTerms")}
          <div className="field">
            <label htmlFor="signedName">
              Sign by typing your full name <span className="hint">(same as above)</span>
            </label>
            <input id="signedName" name="signedName" type="text" required />
            {fieldError("signedName")}
          </div>
          <label className="check">
            <input type="checkbox" name="marketingOptIn" />
            <span>Email me occasional offers. <span className="hint">(Optional. Unsubscribe any time.)</span></span>
          </label>
        </section>

        {error && !error.field && (
          <p className="notice notice-error" role="alert">
            {error.message}
          </p>
        )}
        {error?.field && (
          <p className="notice notice-error" role="alert">
            Please fix the highlighted problem above.
          </p>
        )}
        <p style={{ marginTop: "1rem" }}>
          <button className="btn" type="submit" disabled={submitting || !q.ok || picked.some(soldOut) || added.some(otherTaken)}>
            {submitting ? "Please wait…" : q.ok ? `Pay ${formatGBP(q.depositPence)} deposit` : "Pay deposit"}
          </button>
        </p>
        {!props.stripeOn && (
          <p className="notice notice-warn">
            Test mode: Stripe isn&apos;t connected, so no money will be taken. The booking will be marked as a simulated payment.
          </p>
        )}
      </form>

      <aside className="card summary" aria-label="Price summary">
        <h2 style={{ marginTop: 0 }}>Your price</h2>
        <p className="hint">{date ? prettyDate(date) : "Choose a date"} · {props.postcode}</p>
        {!q.ok ? (
          <p className="notice notice-warn">
            There&apos;s a minimum order of {formatGBP(pricing.zone.min_order_pence)} for your area. Add an extra or a package to book.
          </p>
        ) : (
        <table>
          <tbody>
            <tr>
              <td>{product.name}</td>
              <td>{formatGBP(pricing.productPence)}</td>
            </tr>
            {added.map((o) => (
              <tr key={`p${o.id}`}>
                <td>
                  {more[o.id] > 1 ? `${more[o.id]} × ` : ""}
                  {o.isMain ? `Another ${o.name}` : o.name}
                </td>
                <td>{formatGBP(o.pricePence * more[o.id])}</td>
              </tr>
            ))}
            {picked.map((e) => (
              <tr key={e.id}>
                <td>{chosenQty(e.id) > 1 ? `${chosenQty(e.id)} × ` : ""}{e.name}</td>
                <td>{formatGBP(e.pricePence * chosenQty(e.id))}</td>
              </tr>
            ))}
            {q.discountPence > 0 && (
              <tr>
                <td>{bundle?.name} saving</td>
                <td>−{formatGBP(q.discountPence)}</td>
              </tr>
            )}
            <tr>
              <td>Delivery, setup and collection</td>
              <td>{q.deliveryPence ? formatGBP(q.deliveryPence) : "Free"}</td>
            </tr>
            <tr className="total">
              <td>Total</td>
              <td>{formatGBP(q.totalPence)}</td>
            </tr>
            {props.vatRegistered && (
              <tr className="small">
                <td>Includes VAT of</td>
                <td>{formatGBP(q.vatPence)}</td>
              </tr>
            )}
            <tr>
              <td>Deposit today</td>
              <td>{formatGBP(q.depositPence)}</td>
            </tr>
            <tr>
              <td>Balance</td>
              <td>{formatGBP(q.balancePence)}</td>
            </tr>
          </tbody>
        </table>
        )}
        <p className="hint">
          The balance is taken automatically from the same card {props.balanceDueDays} days before your party. No card fees, no
          extras added later.
        </p>
      </aside>
    </div>
  );
}
