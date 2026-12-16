import Link from "next/link";
import { PostcodeForm } from "@/components/PostcodeForm";
import { ProductImage } from "@/components/ProductImage";
import { getDb } from "@/lib/db";
import { formatGBP } from "@/lib/money";
import { listProducts, listZones } from "@/lib/store";
import { loadBusiness } from "@/lib/tenant";

export default async function BusinessHome({ params }: { params: Promise<{ business: string }> }) {
  const b = loadBusiness((await params).business);
  const base = `/${b.slug}`;
  const db = getDb();
  const products = listProducts(db, b.id);
  // "From" prices include the cheapest delivery charge, so the headline price is one people can actually pay.
  const zones = listZones(db, b.id).filter((z) => z.outward_codes);
  const cheapestDelivery = zones.length ? Math.min(...zones.map((z) => z.charge_pence)) : 0;
  const hero = products.find((p) => p.image_id) ?? products.find((p) => /castle/i.test(p.name)) ?? products[0];
  return (
    <>
      <section className="hero-band">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Bouncy castle and inflatable hire</p>
            <h1>{b.tagline || "Bouncy castles delivered to your party"}</h1>
            <p className="lead">Pick a date, see the full price with delivery included, and book online in a couple of minutes.</p>
            <div id="postcode" className="hero-form">
              <PostcodeForm base={base} />
            </div>
            <ul className="trust">
              <li>Safety tested</li>
              <li>Price includes delivery{b.vat_registered ? " and VAT" : ""}</li>
              <li>Secure card payment</li>
            </ul>
          </div>
          {hero && (
            <div className="hero-art">
              <ProductImage base={base} product={hero} />
            </div>
          )}
        </div>
      </section>

      {products.length > 0 && (
        <section id="inflatables" className="section">
          <div className="section-head">
            <h2>Our inflatables</h2>
            <p className="hint">Enter your postcode to see what&apos;s free on your date.</p>
          </div>
          <div className="product-grid">
            {products.map((p) => (
              <article key={p.id} className="product-card">
                <ProductImage base={base} product={p} />
                <div className="product-body">
                  <h3>{p.name}</h3>
                  <p className="meta">
                    {[p.size_text, p.suitable_for, p.indoor_ok ? "Indoor or outdoor" : "Outdoor"].filter(Boolean).join(" · ")}
                  </p>
                  <div className="product-foot">
                    <p className="from">
                      from <strong>{formatGBP(p.price_pence + cheapestDelivery)}</strong> delivered
                    </p>
                    <Link className="btn btn-small" href={`${base}#postcode`}>
                      Check dates
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section id="how" className="section how">
        <div className="section-head">
          <h2>How it works</h2>
        </div>
        <ol className="steps">
          <li>
            <span className="step-no">1</span>
            <h3>Enter your postcode</h3>
            <p>See what&apos;s available and the full price delivered to you. No surprises at checkout.</p>
          </li>
          <li>
            <span className="step-no">2</span>
            <h3>Pick a date and pay a deposit</h3>
            <p>Your date is secured straight away. The rest is taken automatically a few days before.</p>
          </li>
          <li>
            <span className="step-no">3</span>
            <h3>We deliver, set up and collect</h3>
            <p>Everything is safety tested. You just enjoy the party.</p>
          </li>
        </ol>
      </section>

      {b.about_text && (
        <section className="section about">
          <div className="section-head">
            <h2>About {b.business_name}</h2>
          </div>
          <p style={{ whiteSpace: "pre-wrap" }}>{b.about_text}</p>
        </section>
      )}

      {b.phone && (
        <section className="cta-band">
          <div className="cta-inner">
            <h2>Questions before you book?</h2>
            <a className="btn" href={`tel:${b.phone.replace(/\s/g, "")}`}>
              Call {b.phone}
            </a>
          </div>
        </section>
      )}
    </>
  );
}
