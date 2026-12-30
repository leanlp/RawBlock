import type { NextConfig } from "next";
import { posthogRewrites } from "./config/posthog";

const connectSrc = "'self' https: wss://mempool.space";

const isSecureDeployment = process.env.VERCEL === "1";
const trustedScriptHosts =
  "https://static.cloudflareinsights.com https://cloudflareinsights.com https://va.vercel-scripts.com https://us-assets.i.posthog.com https://us.i.posthog.com https:";
const scriptSrc = `script-src 'self' 'unsafe-inline' 'unsafe-eval' ${trustedScriptHosts}`;

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  scriptSrc,
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline' https:",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https:",
  `connect-src ${connectSrc}`,
  "frame-src 'self' https:",
  "manifest-src 'self'",
  ...(isSecureDeployment ? ["upgrade-insecure-requests"] : []),
].join("; ");

const nextConfig: NextConfig = {
  skipTrailingSlashRedirect: true,
  async rewrites() {
    const analyticsRewrites = await posthogRewrites();
    const compatibilityRewrites = [
      { source: "/health", destination: "/api/health" },
      { source: "/ws", destination: "/api/ws" },
    ];
    return Array.isArray(analyticsRewrites)
      ? [...analyticsRewrites, ...compatibilityRewrites]
      : { ...analyticsRewrites, afterFiles: [...analyticsRewrites.afterFiles ?? [], ...compatibilityRewrites] };
  },
  async headers() {
    const legacyHost = { type: "host" as const, value: "apigoland\\.rawblock\\.net" };
    const legacyCors = ["/api/:path*", "/health", "/ws"].flatMap(source => [
      { source, has: [legacyHost], headers: [{ key: "Vary", value: "Origin" }] },
      {
        source,
        has: [legacyHost, { type: "header" as const, key: "origin", value: "(?<origin>https://(?:www\\.)?rawblock\\.net)" }],
        headers: [
          { key: "Access-Control-Allow-Origin", value: ":origin" },
          { key: "Access-Control-Allow-Methods", value: "GET, HEAD, POST, OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "Content-Type, Authorization, X-Requested-With, X-API-Key, X-Request-ID" },
          { key: "Access-Control-Expose-Headers", value: "X-RawBlock-Data-Source, X-RawBlock-Provider, X-RawBlock-Updated-At" },
          { key: "Access-Control-Max-Age", value: "600" },
        ],
      },
    ]);
    return [
      ...legacyCors,
      {
        source: "/:path*",
        has: [legacyHost],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/_next/static/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/es/:path*",
        headers: [{ key: "Content-Language", value: "es" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/explorer",
        destination: "/explorer/mempool",
        permanent: true,
      },
      {
        source: "/es",
        destination: "/es/academy",
        permanent: true,
      },
      {
        source: "/vitals",
        destination: "/explorer/vitals",
        permanent: true,
      },
      {
        source: "/utxo",
        destination: "/analysis/utxo",
        permanent: true,
      },
      {
        source: "/utxo-set",
        destination: "/analysis/utxo",
        permanent: true,
      },
      {
        source: "/lab/hash",
        destination: "/lab/hashing",
        permanent: true,
      },
      {
        source: "/game/lightning",
        destination: "/lab/lightning",
        permanent: true,
      },
      {
        source: "/labs",
        destination: "/lab/script",
        permanent: true,
      },
      {
        source: "/labs/script-lab",
        destination: "/lab/script",
        permanent: true,
      },
      {
        source: "/labs/script-lab/:path*",
        destination: "/lab/script",
        permanent: true,
      },
      {
        source: "/labs/consensus-debugger",
        destination: "/lab/consensus",
        permanent: true,
      },
      {
        source: "/labs/consensus-debugger/:path*",
        destination: "/lab/consensus",
        permanent: true,
      },
      {
        source: "/labs/:path*",
        destination: "/lab/:path*",
        permanent: true,
      },
      {
        source: "/knowledge",
        destination: "/research",
        permanent: true,
      },
      {
        source: "/knowledge/academy",
        destination: "/academy",
        permanent: true,
      },
      {
        source: "/knowledge/academy/:path*",
        destination: "/academy/:path*",
        permanent: true,
      },
      {
        source: "/knowledge/vulnerabilities",
        destination: "/research/vulnerabilities",
        permanent: true,
      },
      {
        source: "/knowledge/attacks",
        destination: "/research/attacks",
        permanent: true,
      },
      {
        source: "/knowledge/assumptions",
        destination: "/research/assumptions",
        permanent: true,
      },
      {
        source: "/knowledge/policy",
        destination: "/research/policy",
        permanent: true,
      },
      {
        source: "/knowledge/policy-vs-consensus",
        destination: "/research/policy",
        permanent: true,
      },
      {
        source: "/knowledge/:path*",
        destination: "/research",
        permanent: true,
      },
      {
        source: "/sitemap",
        destination: "/sitemap.xml",
        permanent: true,
      },
      {
        source: "/explorer/block",
        destination: "/explorer/blocks",
        permanent: true,
      },
      {
        source: "/learn",
        destination: "/paths/bitcoin-foundations",
        permanent: true,
      },
      {
        source: "/learn/lesson:lesson",
        destination: "/paths/bitcoin-foundations",
        permanent: true,
      },
      {
        source: "/learn/script-lab",
        destination: "/lab/script",
        permanent: true,
      },
      {
        source: "/learn/script-lab/:path*",
        destination: "/lab/script",
        permanent: true,
      },
      {
        source: "/learn/consensus-debugger",
        destination: "/lab/consensus",
        permanent: true,
      },
      {
        source: "/learn/consensus-debugger/:path*",
        destination: "/lab/consensus",
        permanent: true,
      },
      {
        source: "/learn/:path*",
        destination: "/paths/bitcoin-foundations",
        permanent: true,
      },
      {
        source: "/play/mempool-tetris",
        destination: "/game/tetris",
        permanent: true,
      },
      {
        source: "/play/mempool-tetris/:path*",
        destination: "/game/tetris",
        permanent: true,
      },
      {
        source: "/play/mining-simulator",
        destination: "/game/mining",
        permanent: true,
      },
      {
        source: "/play/mining-simulator/:path*",
        destination: "/game/mining",
        permanent: true,
      },
      {
        source: "/play/lightning-simulator",
        destination: "/lab/lightning",
        permanent: true,
      },
      {
        source: "/play/lightning-simulator/:path*",
        destination: "/lab/lightning",
        permanent: true,
      },
      {
        source: "/simulations/mempool-tetris",
        destination: "/game/tetris",
        permanent: true,
      },
      {
        source: "/simulations/mining",
        destination: "/game/mining",
        permanent: true,
      },
      {
        source: "/simulations/lightning",
        destination: "/lab/lightning",
        permanent: true,
      },
      {
        source: "/academy/bitcoin-foundations",
        destination: "/paths/bitcoin-foundations",
        permanent: true,
      },
      {
        source: "/learn/what-is-bitcoin",
        destination: "/paths/bitcoin-foundations",
        permanent: true,
      },
      {
        source: "/learn/lesson1",
        destination: "/paths/bitcoin-foundations",
        permanent: true,
      },
      {
        source: "/learn/script-lab",
        destination: "/lab/script",
        permanent: true,
      },
      {
        source: "/academy/1",
        destination: "/paths/bitcoin-foundations",
        permanent: true,
      },
      {
        source: "/research/policy-vs-consensus",
        destination: "/research/policy",
        permanent: true,
      },
      {
        source: "/tools/bitcoin-transaction-decoder",
        destination: "/explorer/decoder",
        permanent: true,
      },
      {
        source: "/tools/bitcoin-script-debugger",
        destination: "/lab/script",
        permanent: true,
      },
      {
        source: "/tools/taproot-playground",
        destination: "/lab/taproot",
        permanent: true,
      },
      {
        source: "/tools/mempool-explorer",
        destination: "/explorer/mempool",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
