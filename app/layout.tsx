import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Tour, TourButton } from "@/components/Tour";
import "./globals.css";

export const metadata: Metadata = {
  title: "Keystone – first-time buyer helper",
  description: "Plan, save for and buy your first home in the UK, with an AI helper for your questions.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body>
        <div className="shell">
          <header className="top">
            <Link href="/" className="brand">
              Key<span>stone</span>
            </Link>
            <div className="header-right">
              <Nav />
              <TourButton />
            </div>
          </header>
          <main>{children}</main>
        </div>
        <Tour />
      </body>
    </html>
  );
}
