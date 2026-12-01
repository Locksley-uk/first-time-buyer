"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { samePath } from "@/lib/paths";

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
        <Link key={l.href} href={l.href} className={samePath(path, l.href) ? "active" : undefined} aria-current={samePath(path, l.href) ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
