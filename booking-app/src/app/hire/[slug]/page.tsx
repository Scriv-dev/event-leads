import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingForm } from "@/components/BookingForm";
import { getDb } from "@/lib/db";
import { parsePostcode } from "@/lib/postcode";
import { quote } from "@/lib/pricing";
import { findZoneForOutward, getProductBySlug, getSettings } from "@/lib/store";
import { stripeEnabled } from "@/lib/stripe";

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ postcode?: string }>;
}) {
  const { slug } = await params;
  const { postcode = "" } = await searchParams;
  const db = getDb();
  const product = getProductBySlug(db, slug);
  if (!product) notFound();

  const settings = getSettings(db);
  const pc = parsePostcode(postcode);
  const zone = pc ? findZoneForOutward(db, pc.outward) : undefined;
  const q = quote(product, zone, settings);

  if (!pc || !q.ok) {
    return (
      <>
        <h1>{product.name}</h1>
        <p>
          Enter your postcode first so we can show the full price with delivery. <Link href="/">Check your postcode</Link>
        </p>
      </>
    );
  }

  return (
    <>
      <p>
        <Link href={`/hire?postcode=${encodeURIComponent(pc.full)}`}>← Back to all inflatables</Link>
      </p>
      <h1>{product.name}</h1>
      <p className="hint">
        {product.size_text} · {product.suitable_for}
        {product.pipa_tag ? ` · Safety tested (PIPA tag ${product.pipa_tag})` : ""}
      </p>
      <p>{product.description}</p>
      <BookingForm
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
