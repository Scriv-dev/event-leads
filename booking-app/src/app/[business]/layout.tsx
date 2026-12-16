import type { Metadata } from "next";
import Link from "next/link";
import { brandVars, themeOf } from "@/lib/themes";
import { loadBusiness } from "@/lib/tenant";

export async function generateMetadata({ params }: { params: Promise<{ business: string }> }): Promise<Metadata> {
  const b = loadBusiness((await params).business);
  return {
    title: `${b.business_name} | Bouncy castle hire`,
    description: b.tagline || `Book bouncy castles and inflatables online from ${b.business_name}. See the full price, including delivery, before you book.`,
  };
}

export default async function BusinessLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ business: string }>;
}) {
  const b = loadBusiness((await params).business);
  const theme = themeOf(b.theme);
  const base = `/${b.slug}`;
  const tel = b.phone.replace(/\s/g, "");
  return (
    <div className={`site theme-${theme}`} style={brandVars(theme, b.brand_color) as React.CSSProperties}>
      <header className="site-header">
        <div className="container header-inner">
          <Link className="brand" href={base}>
            {b.logo_image_id ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`${base}/img/${b.logo_image_id}`} alt={b.business_name} className="brand-logo" />
            ) : (
              <span className="brand-name">{b.business_name}</span>
            )}
          </Link>
          <nav className="site-nav" aria-label="Main">
            <Link href={`${base}#inflatables`}>Inflatables</Link>
            <Link href={`${base}#how`}>How it works</Link>
            {b.phone && (
              <a className="btn btn-small header-call" href={`tel:${tel}`}>
                Call {b.phone}
              </a>
            )}
          </nav>
        </div>
      </header>
      <main className="container site-main">{children}</main>
      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <strong>{b.business_name}</strong>
            <p>Bouncy castle and inflatable hire. Safety tested, delivered, set up and collected.</p>
          </div>
          <div>
            <strong>Contact</strong>
            <p>
              {b.phone && <a href={`tel:${tel}`}>{b.phone}</a>}
              {b.phone && b.email && <br />}
              {b.email && <a href={`mailto:${b.email}`}>{b.email}</a>}
            </p>
          </div>
          <div>
            <strong>Booking</strong>
            <p>
              <Link href={`${base}/terms`}>Hire terms</Link>
              <br />
              <Link href={`${base}#postcode`}>Check prices</Link>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
