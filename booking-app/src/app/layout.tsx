import type { Metadata } from "next";
import "./globals.css";
import { fontVariables } from "./fonts";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bouncy castle hire bookings",
  description: "Online booking for bouncy castle and party hire companies.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body className={fontVariables}>{children}</body>
    </html>
  );
}
