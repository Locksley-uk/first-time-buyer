import type { Metadata } from "next";

export const metadata: Metadata = { title: "What can I afford?" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
