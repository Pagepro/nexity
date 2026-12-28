import type { NextConfig } from "next";

import { SANITY_CDN_REWRITE } from "./src/lib/sanity-cdn-proxy";
import { SITEMAP_REDIRECT, SITEMAP_REWRITE } from "./src/lib/sitemap";
import { resolveBaseUrl } from "./src/setup/base-url";

export default {
  transpilePackages: ["@meridian/studio"],
  images: {
    formats: ["image/avif", "image/webp"],
    dangerouslyAllowSVG: true,
    qualities: [75, 80, 85, 90],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
      },
    ],
  },

  // No CMS redirects here: src/proxy.ts resolves them per request. Config redirects
  // run first and would keep a deleted redirect alive until the next deploy.
  async redirects() {
    return [SITEMAP_REDIRECT];
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },

  async rewrites() {
    return [SANITY_CDN_REWRITE, SITEMAP_REWRITE];
  },

  turbopack: {
    rules: {
      "*.svg": {
        loaders: [
          {
            loader: "@svgr/webpack",
            options: {
              icon: true,
            },
          },
        ],
        as: "*.js",
      },
    },
  },

  env: {
    SC_DISABLE_SPEEDY: "false",
    NEXT_PUBLIC_BASE_URL: resolveBaseUrl(),
  },

  reactCompiler: true,
  experimental: {
    inlineCss: true,
    globalNotFound: true,
    turbopackFileSystemCacheForDev: true,
    // Otherwise `next dev` writes upgrade instructions for coding agents into AGENTS.md.
    agentUpgrade: false,
  },
} satisfies NextConfig;
