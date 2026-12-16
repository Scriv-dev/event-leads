import { AdminNav } from "@/components/AdminNav";
import { todayISO } from "@/lib/bookings";
import { getDb } from "@/lib/db";
import { formatGBP } from "@/lib/money";
import { listBookings, listZones } from "@/lib/store";
import { stripeEnabled } from "@/lib/stripe";
import { requireAdmin } from "@/lib/tenant";
import { cancelBookingAction, chargeBalanceAction } from "./actions";

const SURFACE: Record<string, string> = { grass: "Grass", hard_standing: "Hard ground (weights)", indoor: "Indoors" };

export default async function AdminDiary({ params }: { params: Promise<{ business: string }> }) {
  const settings = await requireAdmin((await params).business);
  const db = getDb();
  const zones = new Map(listZones(db, settings.id).map((z) => [z.id, z.name]));
  const now = new Date().toISOString();
  const bookings = listBookings(db, settings.id, todayISO()).filter(
    (b) => b.status === "confirmed" || (b.status === "pending" && (b.hold_expires_at ?? "") > now),
  );

  const byDate = new Map<string, typeof bookings>();
  for (const b of bookings) byDate.set(b.event_date, [...(byDate.get(b.event_date) ?? []), b]);

  return (
    <>
      <AdminNav slug={settings.slug} current="" />
      <h1>Upcoming bookings</h1>
      {!stripeEnabled() && (
        <p className="notice notice-warn">Stripe isn&apos;t connected: payments are simulated. Add your Stripe test keys to take real test payments.</p>
      )}
      {byDate.size === 0 && <p>No upcoming bookings yet.</p>}
      {[...byDate.entries()].map(([date, list]) => {
        const dueBy = new Date(`${date}T00:00:00Z`);
        dueBy.setUTCDate(dueBy.getUTCDate() - settings.balance_due_days_before);
        return (
          <section key={date} className="card" style={{ marginBottom: "1rem" }}>
            <h2 style={{ marginTop: 0 }}>
              {new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              <span className="hint"> · {list.length} drop{list.length === 1 ? "" : "s"}</span>
            </h2>
            <div style={{ overflowX: "auto" }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Customer</th>
                    <th>Address</th>
                    <th>Setup</th>
                    <th className="num">Money</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((b) => {
                    const checks = JSON.parse(b.site_checks) as Record<string, boolean>;
                    const balance = b.total_pence - b.paid_pence;
                    return (
                      <tr key={b.id}>
                        <td>
                          {b.product_name}
                          {b.extras_text && (
                            <>
                              <br />
                              <span className="hint">+ {b.extras_text}</span>
                            </>
                          )}
                          <br />
                          <span className="hint">Ref {b.ref}</span>
                        </td>
                        <td>
                          {b.customer_name}
                          <br />
                          <a href={`tel:${b.customer_phone.replace(/\s/g, "")}`}>{b.customer_phone}</a>
                        </td>
                        <td>
                          {b.address_line}, {b.postcode}
                          <br />
                          <span className="hint">{zones.get(b.zone_id ?? 0) ?? ""}</span>
                        </td>
                        <td>
                          {SURFACE[b.surface] ?? b.surface}
                          {!checks.flatGround && (
                            <>
                              <br />
                              <span className="badge badge-warn">Check ground is flat</span>
                            </>
                          )}
                        </td>
                        <td className="num">
                          {formatGBP(b.total_pence)}
                          <br />
                          {b.status === "pending" ? (
                            <span className="badge badge-warn">Awaiting deposit</span>
                          ) : balance > 0 ? (
                            <span className="badge badge-warn">{formatGBP(balance)} due {dueBy.toLocaleDateString("en-GB")}</span>
                          ) : (
                            <span className="badge badge-ok">Paid</span>
                          )}
                          {b.payment_mode === "simulated" && (
                            <>
                              <br />
                              <span className="hint">simulated</span>
                            </>
                          )}
                          {b.balance_payment_link && (
                            <>
                              <br />
                              <span className="badge badge-error">Customer must confirm</span>
                            </>
                          )}
                        </td>
                        <td>
                          {b.status === "confirmed" && balance > 0 && (
                            <form action={chargeBalanceAction}>
                              <input type="hidden" name="ref" value={b.ref} />
                              <input type="hidden" name="business" value={settings.slug} />
                              <button className="btn btn-small" type="submit">Take balance now</button>
                            </form>
                          )}
                          <form action={cancelBookingAction} style={{ marginTop: "0.4rem" }}>
                            <input type="hidden" name="ref" value={b.ref} />
                              <input type="hidden" name="business" value={settings.slug} />
                            <button className="btn btn-small btn-danger" type="submit">Cancel</button>
                          </form>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </>
  );
}
