import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingForm } from "@/components/BookingForm";
import { getDb } from "@/lib/db";
import { parsePostcode } from "@/lib/postcode";
import { quote } from "@/lib/pricing";
import { findZoneForOutward, getProductBySlug } from "@/lib/store";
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

  if (!pc || !q.ok) {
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
      <h1>{product.name}</h1>
      <p className="hint">
        {product.size_text} · {product.suitable_for}
        {product.pipa_tag ? ` · Safety tested (PIPA tag ${product.pipa_tag})` : ""}
      </p>
      <p>{product.description}</p>
      <BookingForm
        base={base}
        product={{ id: product.id, slug: product.slug, name: product.name, indoorOk: Boolean(product.indoor_ok) }}
        postcode={pc.full}
        hasFullPostcode={pc.inward !== null}
        quote={q}
        vatRegistered={Boolean(settings.vat_registered)}
        balanceDueDays={settings.balance_due_days_before}
        stripeOn={stripeEnabled()}
      />
    </>
  );
}
