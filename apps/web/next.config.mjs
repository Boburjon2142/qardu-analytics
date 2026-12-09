/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Self-contained server bundle (.next/standalone) so the VPS needs no node_modules.
  output: "standalone",
  // Only SVG assets are used; avoids a platform-specific `sharp` dependency on the server.
  images: { unoptimized: true },
  // The statistics panel (/stats) is part of this site: one origin, served under /panel/ with its own
  // login page. "Kirish" links there. In production Nginx routes /panel/ straight to the panel; in
  // dev (and as a fallback without Nginx) Next proxies it. The panel must run with
  // STATS_BASE_PATH=/panel (see scripts/dev-all.mjs). Override the target with PANEL_ORIGIN.
  env: {
    NEXT_PUBLIC_PANEL_URL: process.env.NEXT_PUBLIC_PANEL_URL ?? "/panel/",
  },
  // Keep "/panel/" as is: the panel itself redirects /panel -> /panel/, which would otherwise loop
  // with Next's trailing-slash redirect.
  skipTrailingSlashRedirect: true,
  // Dev-only badge: keep it off the "Kirish" button in the bottom-left of the sidebar.
  devIndicators: { position: "bottom-right" },
  async rewrites() {
    const panel = process.env.PANEL_ORIGIN ?? "http://127.0.0.1:8000";
    return [
      // Matches both /panel and /panel/: always hand the panel its canonical /panel/.
      { source: "/panel", destination: `${panel}/panel/` },
      { source: "/panel/:path*", destination: `${panel}/panel/:path*` },
    ];
  },
};

export default nextConfig;
