import type { Metadata } from "next";

export const metadata: Metadata = { title: "Learn the basics" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
