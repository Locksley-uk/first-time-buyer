import type { NextConfig } from "next";

// PAGES=1 builds a static copy for GitHub Pages (https://locksley-uk.github.io/first-time-buyer/).
// GitHub Pages can't run the /api/chat server route, so that build removes it and the
// AI helper answers from the app's built-in guides instead.
const pages = process.env.PAGES === "1";

const nextConfig: NextConfig = pages
  ? {
      output: "export",
      basePath: "/first-time-buyer",
      trailingSlash: true,
      images: { unoptimized: true },
      env: { NEXT_PUBLIC_STATIC_SITE: "1" },
    }
  : {};

export default nextConfig;
