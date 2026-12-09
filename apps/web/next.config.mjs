/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Self-contained server bundle (.next/standalone) so the VPS needs no node_modules.
  output: "standalone",
  // Only SVG assets are used; avoids a platform-specific `sharp` dependency on the server.
  images: { unoptimized: true },
  // The statistics panel is part of this site and is served under /panel/ by Nginx (its own login
  // page). Production builds link "Kirish" there; dev builds keep the dialog unless
  // NEXT_PUBLIC_PANEL_URL is set (e.g. http://localhost:8000/ for a locally running panel).
  env: {
    NEXT_PUBLIC_PANEL_URL:
      process.env.NEXT_PUBLIC_PANEL_URL ?? (process.env.NODE_ENV === "production" ? "/panel/" : ""),
  },
};

export default nextConfig;
