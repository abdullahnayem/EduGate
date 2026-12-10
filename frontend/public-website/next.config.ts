import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "";
const internalApiUrl = process.env.API_INTERNAL_URL || "";

function parseOrigin(value: string): URL | null {
  try {
    return value ? new URL(value) : null;
  } catch {
    return null;
  }
}

// Media is served by the API under /media. In production the API is same-origin (empty
// NEXT_PUBLIC_API_URL) so media lives on the site origin; in dev it lives on the API origin.
const mediaOrigins = [parseOrigin(apiUrl) ?? parseOrigin(siteUrl)].filter((u): u is URL => u !== null);
const connectOrigins = [parseOrigin(apiUrl)].filter((u): u is URL => u !== null);
const usesLocalHost = [...mediaOrigins, parseOrigin(internalApiUrl)].some(
  (u) => u && ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname),
);

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${mediaOrigins.map((u) => u.origin).join(" ")}`.trim(),
  "font-src 'self' data:",
  `connect-src 'self' ${connectOrigins.map((u) => u.origin).join(" ")}${isDev ? " ws:" : ""}`.trim(),
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  turbopack: { root: process.cwd() },
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    remotePatterns: mediaOrigins.map((u) => ({
      protocol: u.protocol.replace(":", "") as "http" | "https",
      hostname: u.hostname,
      port: u.port,
      pathname: "/media/**",
    })),
    dangerouslyAllowLocalIP: usesLocalHost,
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Content-Security-Policy", value: csp },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // The API (sitemap + legacy redirects) emits /blog/... ; the site serves /blogs/...
      { source: "/blog", destination: "/blogs", permanent: true },
      { source: "/blog/:slug", destination: "/blogs/:slug", permanent: true },
      { source: "/privacy-policy", destination: "/policy-and-conditions", permanent: true },
      { source: "/success-stories", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
