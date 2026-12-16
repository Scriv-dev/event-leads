import type { Metadata } from "next";
import Link from "next/link";
import { loadBusiness } from "@/lib/tenant";

export async function generateMetadata({ params }: { params: Promise<{ business: string }> }): Promise<Metadata> {
  const b = loadBusiness((await params).business);
  return {
    title: `${b.business_name} | Bouncy castle hire`,
    description: `Book bouncy castles and inflatables online from ${b.business_name}. See the full price, including delivery, before you book.`,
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
  return (
    <>
      <header className="site-header">
        <div className="container">
          <Link href={`/${b.slug}`}>{b.business_name}</Link>
          {b.phone && (
            <a className="phone" href={`tel:${b.phone.replace(/\s/g, "")}`}>
              {b.phone}
            </a>
          )}
        </div>
      </header>
      <main className="container">{children}</main>
      <footer className="container site-footer">
        <p>
          {b.business_name} · <Link href={`/${b.slug}/terms`}>Hire terms</Link> · {b.email}
        </p>
      </footer>
    </>
  );
}
