import Link from "next/link";
import { PostcodeForm } from "@/components/PostcodeForm";
import { ProductImage } from "@/components/ProductImage";
import { getDb } from "@/lib/db";
import { formatGBP } from "@/lib/money";
import { parsePostcode } from "@/lib/postcode";
import { quote } from "@/lib/pricing";
import { findZoneForOutward, listProducts } from "@/lib/store";
import { loadBusiness } from "@/lib/tenant";

export default async function HirePage({
  params,
  searchParams,
}: {
  params: Promise<{ business: string }>;
  searchParams: Promise<{ postcode?: string }>;
}) {
  const { postcode = "" } = await searchParams;
  const db = getDb();
  const settings = loadBusiness((await params).business);
  const base = `/${settings.slug}`;
  const pc = parsePostcode(postcode);

  if (!pc) {
    return (
      <>
        <h1>Check your postcode</h1>
        <PostcodeForm
          base={base}
          defaultValue={postcode}
          error={postcode ? "That doesn't look like a UK postcode. Try something like S66 8AB." : undefined}
        />
      </>
    );
  }

  const zone = findZoneForOutward(db, settings.id, pc.outward);
  if (!zone) {
    return (
      <>
        <h1>Sorry, we don&apos;t deliver to {pc.outward} yet</h1>
        <p>
          Give us a call on <a href={`tel:${settings.phone.replace(/\s/g, "")}`}>{settings.phone}</a> and we&apos;ll
          see what we can do, or try another postcode.
        </p>
        <PostcodeForm base={base} defaultValue={postcode} />
      </>
    );
  }

  const products = listProducts(db, settings.id);
  return (
    <>
      <h1>Available for {pc.full}</h1>
      <p className="hint">
        Prices include delivery to {zone.name}
        {settings.vat_registered ? " and VAT" : ""}. That&apos;s the price you pay.{" "}
        <Link href={base}>Change postcode</Link>
      </p>
      <div className="product-grid">
        {products.map((p) => {
          const q = quote(p, zone, settings);
          return (
            <article key={p.id} className="product-card">
              <ProductImage base={base} product={p} />
              <div className="product-body">
              <h3>{p.name}</h3>
              <p className="meta">
                {p.size_text} · {p.suitable_for}
                {p.indoor_ok ? " · Indoor or outdoor" : " · Outdoor only"}
              </p>
              <p>{p.description}</p>
              {q.ok ? (
                <div className="product-foot">
                  <p className="from">
                    <strong>{formatGBP(q.totalPence)}</strong> delivered
                  </p>
                  <Link className="btn btn-small" href={`${base}/hire/${p.slug}?postcode=${encodeURIComponent(pc.full)}`}>
                    Check dates and book
                  </Link>
                </div>
              ) : (
                <p className="notice notice-warn">
                  Minimum order for your area is {formatGBP(q.minOrderPence ?? 0)}. Call us to add extras.
                </p>
              )}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
