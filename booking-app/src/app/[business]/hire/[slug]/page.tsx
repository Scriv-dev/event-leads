import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingForm } from "@/components/BookingForm";
import { ProductImage } from "@/components/ProductImage";
import { getDb } from "@/lib/db";
import { parsePostcode } from "@/lib/postcode";
import { quote } from "@/lib/pricing";
import { findZoneForOutward, getProductBySlug, listBundles, listExtras, listProducts } from "@/lib/store";
import { loadBusiness } from "@/lib/tenant";
import { stripeEnabled } from "@/lib/stripe";

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ business: string; slug: string }>;
  searchParams: Promise<{ postcode?: string }>;
}) {
  const { business: businessSlug, slug } = await params;
  const settings = loadBusiness(businessSlug);
  const base = `/${settings.slug}`;
  const { postcode = "" } = await searchParams;
  const db = getDb();
  const product = getProductBySlug(db, settings.id, slug);
  if (!product) notFound();

  const pc = parsePostcode(postcode);
  const zone = pc ? findZoneForOutward(db, settings.id, pc.outward) : undefined;
  const q = quote(product, zone, settings);
  const extras = listExtras(db, settings.id);

  // Below the area's minimum order is fine here: extras or a package can bring it up.
  if (!pc || !zone || (!q.ok && q.reason !== "below_minimum")) {
    return (
      <>
        <h1>{product.name}</h1>
        <p>
          Enter your postcode first so we can show the full price with delivery. <Link href={base}>Check your postcode</Link>
        </p>
      </>
    );
  }

  return (
    <>
      <p>
        <Link href={`${base}/hire?postcode=${encodeURIComponent(pc.full)}`}>← Back to all inflatables</Link>
      </p>
      <div className="product-intro">
        <ProductImage base={base} product={product} />
        <div>
      <h1>{product.name}</h1>
      <p className="hint">
        {product.size_text} · {product.suitable_for}
        {product.pipa_tag ? ` · Safety tested (PIPA tag ${product.pipa_tag})` : ""}
      </p>
      <p>{product.description}</p>
        </div>
      </div>
      <BookingForm
        base={base}
        product={{ id: product.id, slug: product.slug, name: product.name, indoorOk: Boolean(product.indoor_ok) }}
        postcode={pc.full}
        hasFullPostcode={pc.inward !== null}
        pricing={{
          productPence: product.price_pence,
          zone: { charge_pence: zone.charge_pence, min_order_pence: zone.min_order_pence },
          settings: {
            vat_registered: settings.vat_registered,
            vat_rate_percent: settings.vat_rate_percent,
            deposit_percent: settings.deposit_percent,
            deposit_min_pence: settings.deposit_min_pence,
          },
        }}
        extras={extras.map((e) => ({
          id: e.id, name: e.name, description: e.description, pricePence: e.price_pence, maxPerBooking: e.max_per_booking,
        }))}
        bundles={listBundles(db, settings.id, { productId: product.id })
          .filter((b) => b.extras.every((i) => extras.some((e) => e.id === i.extra_id)))
          .map((b) => ({
          id: b.id, name: b.name, description: b.description, discountPence: b.discount_pence,
          extras: b.extras.map((i) => ({ extraId: i.extra_id, qty: i.qty })),
        }))}
        others={listProducts(db, settings.id)
          .filter((p) => p.id !== product.id || p.quantity > 1)
          .sort((x, y) => Number(y.id === product.id) - Number(x.id === product.id))
          .map((p) => ({ id: p.id, name: p.name, pricePence: p.price_pence, sizeText: p.size_text, owned: p.quantity, isMain: p.id === product.id }))}
        vatRegistered={Boolean(settings.vat_registered)}
        balanceDueDays={settings.balance_due_days_before}
        stripeOn={stripeEnabled()}
      />
    </>
  );
}
