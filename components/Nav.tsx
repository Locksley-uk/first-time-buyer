"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "My plan" },
  { href: "/guide", label: "Guide" },
  { href: "/afford", label: "Afford" },
  { href: "/save", label: "Save" },
  { href: "/homes", label: "Homes" },
  { href: "/tracker", label: "Tracker" },
  { href: "/learn", label: "Learn" },
  { href: "/helper", label: "Ask AI" },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav className="main" aria-label="Main">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className={path === l.href ? "active" : undefined}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
