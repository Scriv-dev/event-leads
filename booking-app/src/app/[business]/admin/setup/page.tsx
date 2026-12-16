import { AdminNav } from "@/components/AdminNav";
import { getDb } from "@/lib/db";
import { listBundles, listExtras, listProducts, listZones, type Bundle, type Extra, type Product, type Zone } from "@/lib/store";
import { requireAdmin } from "@/lib/tenant";
import { todayISO, addDaysISO } from "@/lib/bookings";
import { deleteZoneAction, saveBundleAction, saveExtraAction, saveProductAction, saveSettingsAction, saveZoneAction } from "../actions";
import { formatGBP } from "@/lib/money";

const pounds = (p: number) => (p / 100).toFixed(2);

function safetyBadge(p: Product) {
  if (!p.pipa_tag) return <span className="badge badge-warn">No PIPA tag</span>;
  if (!p.pipa_expiry || p.pipa_expiry <= todayISO()) return <span className="badge badge-error">Test expired: can&apos;t be booked</span>;
  if (p.pipa_expiry <= addDaysISO(todayISO(), 30)) return <span className="badge badge-warn">Test due by {p.pipa_expiry}</span>;
  return <span className="badge badge-ok">Tested until {p.pipa_expiry}</span>;
}

function ProductForm({ p, slug }: { p?: Product; slug: string }) {
  return (
    <form action={saveProductAction} className="card" style={{ marginBottom: "1rem" }} encType="multipart/form-data">
      <input type="hidden" name="id" value={p?.id ?? ""} />
      <input type="hidden" name="business" value={slug} />
      <h3>{p ? p.name : "Add an inflatable"} {p && safetyBadge(p)}</h3>
      <div className="grid">
        <div className="field"><label htmlFor={`n${p?.id}`}>Name</label><input id={`n${p?.id}`} name="name" type="text" defaultValue={p?.name} required /></div>
        <div className="field"><label htmlFor={`pr${p?.id}`}>Price (£, what the customer pays)</label><input id={`pr${p?.id}`} name="price" type="text" inputMode="decimal" defaultValue={p ? pounds(p.price_pence) : ""} required /></div>
        <div className="field"><label htmlFor={`q${p?.id}`}>How many you own</label><input id={`q${p?.id}`} name="quantity" type="number" min={0} defaultValue={p?.quantity ?? 1} /></div>
        <div className="field"><label htmlFor={`s${p?.id}`}>Size</label><input id={`s${p?.id}`} name="size_text" type="text" defaultValue={p?.size_text} /></div>
        <div className="field"><label htmlFor={`a${p?.id}`}>Suitable for</label><input id={`a${p?.id}`} name="suitable_for" type="text" defaultValue={p?.suitable_for} /></div>
        <div className="field"><label htmlFor={`t${p?.id}`}>PIPA tag number</label><input id={`t${p?.id}`} name="pipa_tag" type="text" defaultValue={p?.pipa_tag} /></div>
        <div className="field"><label htmlFor={`e${p?.id}`}>PIPA test expiry</label><input id={`e${p?.id}`} name="pipa_expiry" type="date" defaultValue={p?.pipa_expiry ?? ""} /></div>
      </div>
      <div className="field"><label htmlFor={`d${p?.id}`}>Description</label><textarea id={`d${p?.id}`} name="description" rows={2} defaultValue={p?.description} /></div>
      <div className="field">
        <label htmlFor={`ph${p?.id}`}>Photo <span className="hint">(JPG, PNG or WebP, up to 3 MB. A wide photo works best.)</span></label>
        {p?.image_id && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/${slug}/img/${p.image_id}`} alt="" style={{ maxWidth: 220, borderRadius: 8 }} />
        )}
        <input id={`ph${p?.id}`} name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/gif" />
        {p?.image_id && <label className="check"><input type="checkbox" name="remove_photo" /> Remove photo</label>}
      </div>
      <label className="check"><input type="checkbox" name="indoor_ok" defaultChecked={Boolean(p?.indoor_ok)} /> Can be used indoors</label>
      <label className="check"><input type="checkbox" name="active" defaultChecked={p ? Boolean(p.active) : true} /> Show on the website</label>
      <button className="btn btn-small" type="submit">{p ? "Save" : "Add"}</button>
    </form>
  );
}

function ZoneForm({ z, slug }: { z?: Zone; slug: string }) {
  return (
    <div className="card" style={{ marginBottom: "1rem" }}>
      <form action={saveZoneAction}>
        <input type="hidden" name="id" value={z?.id ?? ""} />
        <input type="hidden" name="business" value={slug} />
        <div className="grid">
          <div className="field"><label htmlFor={`zn${z?.id}`}>Area name</label><input id={`zn${z?.id}`} name="name" type="text" defaultValue={z?.name} required /></div>
          <div className="field"><label htmlFor={`zc${z?.id}`}>Delivery charge (£)</label><input id={`zc${z?.id}`} name="charge" type="text" inputMode="decimal" defaultValue={z ? pounds(z.charge_pence) : "0"} /></div>
          <div className="field"><label htmlFor={`zm${z?.id}`}>Minimum order (£)</label><input id={`zm${z?.id}`} name="min_order" type="text" inputMode="decimal" defaultValue={z ? pounds(z.min_order_pence) : "0"} /></div>
        </div>
        <div className="field">
          <label htmlFor={`zo${z?.id}`}>Postcode areas <span className="hint">(first half of the postcode, e.g. S66, S60, DN1)</span></label>
          <input id={`zo${z?.id}`} name="outward_codes" type="text" defaultValue={z?.outward_codes.replace(/,/g, ", ")} required />
        </div>
        <button className="btn btn-small" type="submit">{z ? "Save" : "Add area"}</button>
      </form>
      {z && (
        <form action={deleteZoneAction} style={{ marginTop: "0.5rem" }}>
          <input type="hidden" name="id" value={z.id} />
          <input type="hidden" name="business" value={slug} />
          <button className="btn btn-small btn-secondary" type="submit">Remove area</button>
        </form>
      )}
    </div>
  );
}

function ExtraForm({ e, slug }: { e?: Extra; slug: string }) {
  const k = `x${e?.id ?? "new"}`;
  return (
    <form action={saveExtraAction} className="card" style={{ marginBottom: "1rem" }}>
      <input type="hidden" name="id" value={e?.id ?? ""} />
      <input type="hidden" name="business" value={slug} />
      <h3>{e ? e.name : "Add an extra"}</h3>
      <div className="grid">
        <div className="field"><label htmlFor={`${k}n`}>Name</label><input id={`${k}n`} name="name" type="text" defaultValue={e?.name} required /></div>
        <div className="field"><label htmlFor={`${k}p`}>Price (£ each)</label><input id={`${k}p`} name="price" type="text" inputMode="decimal" defaultValue={e ? pounds(e.price_pence) : ""} required /></div>
        <div className="field"><label htmlFor={`${k}q`}>How many you own <span className="hint">(0 = no limit)</span></label><input id={`${k}q`} name="quantity" type="number" min={0} defaultValue={e?.quantity ?? 1} /></div>
        <div className="field"><label htmlFor={`${k}m`}>Most per booking</label><input id={`${k}m`} name="max_per_booking" type="number" min={1} defaultValue={e?.max_per_booking ?? 1} /></div>
      </div>
      <div className="field"><label htmlFor={`${k}d`}>Description</label><input id={`${k}d`} name="description" type="text" defaultValue={e?.description} /></div>
      <label className="check"><input type="checkbox" name="active" defaultChecked={e ? Boolean(e.active) : true} /> Offer on the website</label>
      <button className="btn btn-small" type="submit">{e ? "Save" : "Add extra"}</button>
    </form>
  );
}

function BundleForm({ b, slug, products, extras }: { b?: Bundle; slug: string; products: Product[]; extras: Extra[] }) {
  const k = `b${b?.id ?? "new"}`;
  const product = products.find((p) => p.id === b?.product_id);
  const full = product ? product.price_pence + extras.filter((e) => b?.extras.some((i) => i.extra_id === e.id)).reduce((t, e) => t + e.price_pence, 0) : 0;
  return (
    <form action={saveBundleAction} className="card" style={{ marginBottom: "1rem" }}>
      <input type="hidden" name="id" value={b?.id ?? ""} />
      <input type="hidden" name="business" value={slug} />
      <h3>
        {b ? b.name : "Add a package"}
        {b && product && <span className="hint"> · {formatGBP(full - b.discount_pence)} instead of {formatGBP(full)} (before delivery)</span>}
      </h3>
      <div className="grid">
        <div className="field"><label htmlFor={`${k}n`}>Package name</label><input id={`${k}n`} name="name" type="text" defaultValue={b?.name} required /></div>
        <div className="field">
          <label htmlFor={`${k}p`}>Inflatable</label>
          <select id={`${k}p`} name="product_id" defaultValue={b?.product_id ?? ""} required>
            <option value="" disabled>Choose one</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="field"><label htmlFor={`${k}s`}>Saving (£)</label><input id={`${k}s`} name="discount" type="text" inputMode="decimal" defaultValue={b ? pounds(b.discount_pence) : "0"} /></div>
      </div>
      <fieldset style={{ border: 0, padding: 0 }}>
        <legend>Extras included</legend>
        {extras.map((e) => (
          <label key={e.id} className="check">
            <input type="checkbox" name="extra_ids" value={e.id} defaultChecked={b?.extras.some((i) => i.extra_id === e.id)} /> {e.name} ({formatGBP(e.price_pence)})
          </label>
        ))}
      </fieldset>
      <div className="field"><label htmlFor={`${k}d`}>Description</label><input id={`${k}d`} name="description" type="text" defaultValue={b?.description} /></div>
      <label className="check"><input type="checkbox" name="active" defaultChecked={b ? Boolean(b.active) : true} /> Offer on the website</label>
      <button className="btn btn-small" type="submit">{b ? "Save" : "Add package"}</button>
    </form>
  );
}

export default async function SetupPage({
  params,
  searchParams,
}: {
  params: Promise<{ business: string }>;
  searchParams: Promise<{ photo_error?: string }>;
}) {
  const s = await requireAdmin((await params).business);
  const { photo_error } = await searchParams;
  const db = getDb();
  const products = listProducts(db, s.id, { includeInactive: true });
  const extras = listExtras(db, s.id, { includeInactive: true });
  const bundles = listBundles(db, s.id, { includeInactive: true });
  return (
    <>
      <AdminNav slug={s.slug} current="/setup" />
      {photo_error && <p className="notice notice-error" role="alert">{photo_error}</p>}

      <h1>Inflatables</h1>
      <p className="hint">Inflatables whose PIPA test will have run out can&apos;t be booked for that date.</p>
      {listProducts(db, s.id, { includeInactive: true }).map((p) => <ProductForm key={p.id} p={p} slug={s.slug} />)}
      <ProductForm slug={s.slug} />

      <h1>Extras</h1>
      <p className="hint">Add-ons customers can tick when booking, like a generator, safety mats or a popcorn machine. We stop people booking more than you own on the same day.</p>
      {extras.map((e) => <ExtraForm key={e.id} e={e} slug={s.slug} />)}
      <ExtraForm slug={s.slug} />

      <h1>Packages</h1>
      <p className="hint">An inflatable plus some extras for a set saving. Customers see the package on that inflatable&apos;s page.</p>
      {bundles.map((b) => <BundleForm key={b.id} b={b} slug={s.slug} products={products} extras={extras} />)}
      {products.length > 0 && <BundleForm slug={s.slug} products={products} extras={extras} />}

      <h1>Delivery areas</h1>
      <p className="hint">Customers see prices with delivery included as soon as they enter their postcode.</p>
      {listZones(db, s.id).filter((z) => z.outward_codes).map((z) => <ZoneForm key={z.id} z={z} slug={s.slug} />)}
      <ZoneForm slug={s.slug} />

      <h1>Business settings</h1>
      <form action={saveSettingsAction} className="card">
        <input type="hidden" name="business" value={s.slug} />
        <div className="grid">
          <div className="field"><label htmlFor="bn">Business name</label><input id="bn" name="business_name" type="text" defaultValue={s.business_name} /></div>
          <div className="field"><label htmlFor="ph">Phone</label><input id="ph" name="phone" type="tel" defaultValue={s.phone} /></div>
          <div className="field"><label htmlFor="em">Email</label><input id="em" name="email" type="email" defaultValue={s.email} /></div>
          <div className="field"><label htmlFor="dp">Deposit (%)</label><input id="dp" name="deposit_percent" type="number" min={0} max={100} defaultValue={s.deposit_percent} /></div>
          <div className="field"><label htmlFor="dm">Minimum deposit (£)</label><input id="dm" name="deposit_min" type="text" defaultValue={pounds(s.deposit_min_pence)} /></div>
          <div className="field"><label htmlFor="bd">Take balance this many days before</label><input id="bd" name="balance_due_days_before" type="number" min={0} defaultValue={s.balance_due_days_before} /></div>
          <div className="field"><label htmlFor="cf">Free cancellation up to (days before)</label><input id="cf" name="cancellation_free_days" type="number" min={0} defaultValue={s.cancellation_free_days} /></div>
          <div className="field"><label htmlFor="cp">Late cancellation fee (% of total)</label><input id="cp" name="cancellation_fee_percent" type="number" min={0} max={100} defaultValue={s.cancellation_fee_percent} /></div>
        </div>
        <div className="field">
          <label htmlFor="wp">If you cancel because of the weather</label>
          <select id="wp" name="weather_policy" defaultValue={s.weather_policy}>
            <option value="full_refund">Full refund, including the deposit (recommended)</option>
            <option value="credit_or_refund">Customer chooses a refund or a new date</option>
            <option value="credit_only">Credit for a new date only (may count as an unfair term)</option>
          </select>
        </div>
        <label className="check"><input type="checkbox" name="vat_registered" defaultChecked={Boolean(s.vat_registered)} /> VAT registered (prices include 20% VAT)</label>
        <div className="field">
          <label htmlFor="np">New admin password <span className="hint">(at least 10 characters; leave blank to keep the current one)</span></label>
          <input id="np" name="new_password" type="password" autoComplete="new-password" minLength={10} />
        </div>
        <button className="btn btn-small" type="submit">Save settings</button>
      </form>
    </>
  );
}
