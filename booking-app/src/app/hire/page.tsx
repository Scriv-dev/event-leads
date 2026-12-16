import Link from "next/link";
import { PostcodeForm } from "@/components/PostcodeForm";
import { getDb } from "@/lib/db";
import { formatGBP } from "@/lib/money";
import { parsePostcode } from "@/lib/postcode";
import { quote } from "@/lib/pricing";
import { findZoneForOutward, getSettings, listProducts } from "@/lib/store";

export default async function HirePage({ searchParams }: { searchParams: Promise<{ postcode?: string }> }) {
  const { postcode = "" } = await searchParams;
  const db = getDb();
  const settings = getSettings(db);
  const pc = parsePostcode(postcode);

  if (!pc) {
    return (
      <>
        <h1>Check your postcode</h1>
        <PostcodeForm
          defaultValue={postcode}
          error={postcode ? "That doesn't look like a UK postcode. Try something like S66 8AB." : undefined}
        />
      </>
    );
  }

  const zone = findZoneForOutward(db, pc.outward);
  if (!zone) {
    return (
      <>
        <h1>Sorry, we don&apos;t deliver to {pc.outward} yet</h1>
        <p>
          Give us a call on <a href={`tel:${settings.phone.replace(/\s/g, "")}`}>{settings.phone}</a> and we&apos;ll
          see what we can do, or try another postcode.
        </p>
        <PostcodeForm defaultValue={postcode} />
      </>
    );
  }

  const products = listProducts(db);
  return (
    <>
      <h1>Available for {pc.full}</h1>
      <p className="hint">
        Prices include delivery to {zone.name}
        {settings.vat_registered ? " and VAT" : ""}. That&apos;s the price you pay.{" "}
        <Link href="/">Change postcode</Link>
      </p>
      <div className="grid">
        {products.map((p) => {
          const q = quote(p, zone, settings);
          return (
            <article key={p.id} className="card product-card">
              <h2>{p.name}</h2>
              <p className="meta">
                {p.size_text} · {p.suitable_for}
                {p.indoor_ok ? " · Indoor or outdoor" : " · Outdoor only"}
              </p>
              <p>{p.description}</p>
              {q.ok ? (
                <>
                  <p className="price">
                    {formatGBP(q.totalPence)} <small>delivered</small>
                  </p>
                  <Link className="btn" href={`/hire/${p.slug}?postcode=${encodeURIComponent(pc.full)}`}>
                    Check dates and book
                  </Link>
                </>
              ) : (
                <p className="notice notice-warn">
                  Minimum order for your area is {formatGBP(q.minOrderPence ?? 0)}. Call us to add extras.
                </p>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
