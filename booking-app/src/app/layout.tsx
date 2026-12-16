import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { getDb } from "@/lib/db";
import { getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = getSettings(getDb());
  return {
    title: `${s.business_name} | Bouncy castle hire`,
    description: `Book bouncy castles and inflatables online from ${s.business_name}. See the full price, including delivery, before you book.`,
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const s = getSettings(getDb());
  return (
    <html lang="en-GB">
      <body>
        <header className="site-header">
          <div className="container">
            <Link href="/">{s.business_name}</Link>
            <a className="phone" href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a>
          </div>
        </header>
        <main className="container">{children}</main>
        <footer className="container site-footer">
          <p>
            {s.business_name} · <Link href="/terms">Hire terms</Link> · {s.email}
          </p>
        </footer>
      </body>
    </html>
  );
}
