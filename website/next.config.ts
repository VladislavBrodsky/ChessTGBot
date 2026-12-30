import path from "node:path";
import type { NextConfig } from "next";

// The design tokens live outside this app (design-system/website/theme.css), so
// both the bundler root and the file-tracing root are the repo root.
const repoRoot = path.join(import.meta.dirname, "..");

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: repoRoot,
  outputFileTracingIncludes: { "/*": ["./src/content/articles/**/*.json"] },
  turbopack: { root: repoRoot },
  poweredByHeader: false,
  reactStrictMode: true,
  devIndicators: false,
  compress: true,
  images: {
    formats: ["image/webp"],
    deviceSizes: [360, 480, 640, 750, 828, 1080, 1200],
    imageSizes: [24, 32, 48, 64, 96, 128, 256, 384, 448],
    minimumCacheTTL: 31536000,
  },
  experimental: {
    agentUpgrade: "security",
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.web3chess.online" }],
        destination: "https://web3chess.online/:path*",
        permanent: true,
      },
      {
        source: "/:locale(en|es|fr|de|ru|pt|zh|hi|ar|ja)/login",
        destination: "https://app.web3chess.online/:locale/login",
        permanent: true,
      },
      {
        source: "/:locale(en|es|fr|de|ru|pt|zh|hi|ar|ja)",
        destination: "https://app.web3chess.online/:locale/home",
        permanent: true,
      },
      {
        source: "/login",
        destination: "https://app.web3chess.online/en/login",
        permanent: true,
      },
      {
        // Retired 2026-11-27: described the Daily Arena (paused) with formats it never had.
        source: "/blog/synchronous-arena-matchmaking-vs-stale-queues",
        destination: "/how-it-works",
        permanent: true,
      },
      {
        source: "/creatives",
        destination: "/canvas",
        permanent: true,
      },
      {
        source: "/",
        has: [{ type: "query", key: "puzzle" }],
        destination: "/academy#challenge",
        permanent: false,
      },
      // First-party social bio short-links -> attributed intent-preserving Mini App launches
      ...[
        ["/yt", "mk_yt_play_bio"],
        ["/go/yt", "mk_yt_play_bio"],
        ["/yt-academy", "mk_yt_academy_bio"],
        ["/go/yt-academy", "mk_yt_academy_bio"],
        ["/ig", "mk_ig_play_bio"],
        ["/go/ig", "mk_ig_play_bio"],
        ["/ig-academy", "mk_ig_academy_bio"],
        ["/go/ig-academy", "mk_ig_academy_bio"],
        ["/fb", "mk_fb_play_bio"],
        ["/go/fb", "mk_fb_play_bio"],
        ["/x", "mk_x_play_bio"],
        ["/go/x", "mk_x_play_bio"],
      ].map(([source, code]) => ({
        source,
        destination: `https://t.me/${(process.env.NEXT_PUBLIC_BOT_USERNAME || "chess_matbot").trim().replace(/^@+/, "")}/Web3Chess?startapp=${code}`,
        permanent: false,
      })),
    ];
  },
  async headers() {
    return [
      {
        // Browsers go straight to HTTPS on repeat visits instead of taking the
        // http -> https redirect first. No includeSubDomains: other subdomains
        // are not under this service's control.
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      {
        source: "/((?!_next|favicon.ico|a3k).*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=0, must-revalidate",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
