"use client";

import { useEffect, useMemo, useState } from "react";
import { formatGBP } from "@/lib/money";
import type { Quote } from "@/lib/pricing";

type Day = { date: string; available: boolean; reason?: string };
type OkQuote = Extract<Quote, { ok: true }>;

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
  quote: OkQuote;
  vatRegistered: boolean;
  balanceDueDays: number;
  stripeOn: boolean;
}) {
  const { product, quote: q } = props;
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
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError({ message: data.error ?? "Something went wrong. Please try again.", field: data.field });
        if (data.field === "date") {
          setDate(null);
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
          <button className="btn" type="submit" disabled={submitting}>
            {submitting ? "Please wait…" : `Pay ${formatGBP(q.depositPence)} deposit`}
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
        <table>
          <tbody>
            <tr>
              <td>{product.name}</td>
              <td>{formatGBP(q.itemsPence)}</td>
            </tr>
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
        <p className="hint">
          The balance is taken automatically from the same card {props.balanceDueDays} days before your party. No card fees, no
          extras added later.
        </p>
      </aside>
    </div>
  );
}
