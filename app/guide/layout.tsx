import type { Metadata } from "next";

export const metadata: Metadata = { title: "Step-by-step guide" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
