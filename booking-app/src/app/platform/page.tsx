import Link from "next/link";
import { getDb } from "@/lib/db";
import { listBusinesses } from "@/lib/store";
import { listOpenFlags } from "@/lib/support";
import { setCustomDomainAction, setStripeAccountAction } from "./actions";
import { CreateBusinessForm } from "./CreateBusinessForm";

export default function PlatformPage() {
  const db = getDb();
  const businesses = listBusinesses(db);
  const counts = new Map(
    (db.prepare("SELECT business_id, COUNT(*) AS n FROM bookings WHERE status = 'confirmed' GROUP BY business_id").all() as {
      business_id: number;
      n: number;
    }[]).map((r) => [r.business_id, r.n]),
  );
  const openCount = listOpenFlags(db).length;
  return (
    <main className="container">
      <h1>Hire companies</h1>
      <p><Link href="/platform/support">Support inbox</Link>{openCount > 0 && <> · <span className="badge badge-warn">{openCount} need you</span></>}</p>
      <p className="hint">Each company has its own site, admin login, products, delivery areas, bookings and Stripe account.</p>
      <div style={{ overflowX: "auto" }}>
        <table className="table" style={{ marginBottom: "2rem" }}>
          <thead>
            <tr><th>Company</th><th>Site</th><th className="num">Bookings</th><th>Own domain</th><th>Stripe account</th></tr>
          </thead>
          <tbody>
            {businesses.map((b) => (
              <tr key={b.id}>
                <td>{b.business_name}<br /><span className="hint">{b.email}</span></td>
                <td><Link href={`/${b.slug}`}>/{b.slug}</Link> · <Link href={`/${b.slug}/admin`}>admin</Link></td>
                <td className="num">{counts.get(b.id) ?? 0}</td>
                <td>
                  <form action={setCustomDomainAction} className="inline-form">
                    <input type="hidden" name="id" value={b.id} />
                    <label className="sr-only" htmlFor={`dom${b.id}`}>Own domain for {b.business_name}</label>
                    <input id={`dom${b.id}`} name="custom_domain" type="text" placeholder="www.example.co.uk" defaultValue={b.custom_domain ?? ""} />
                    <button className="btn btn-small" type="submit">Save</button>
                  </form>
                </td>
                <td>
                  <form action={setStripeAccountAction} className="inline-form">
                    <input type="hidden" name="id" value={b.id} />
                    <label className="sr-only" htmlFor={`acct${b.id}`}>Stripe account for {b.business_name}</label>
                    <input id={`acct${b.id}`} name="stripe_account_id" type="text" placeholder="acct_…" defaultValue={b.stripe_account_id ?? ""} />
                    <button className="btn btn-small" type="submit">Save</button>
                  </form>
                  {!b.stripe_account_id && <span className="badge badge-warn">Not connected: payments go to the platform account</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CreateBusinessForm />
    </main>
  );
}
