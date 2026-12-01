/** "/guide/" -> "/guide", "" -> "/". GitHub Pages serves pages with a trailing slash. */
export function samePath(a: string | null | undefined, b: string): boolean {
  const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p) || "/";
  return norm(a ?? "/") === norm(b);
}
