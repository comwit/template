import type { NextConfig } from "next";
import { readAppVersion } from "./scripts/app-version.mjs";
import { frameHeaderRules } from "./scripts/frame-policy.mjs";
import { createRequire } from "node:module";
import { ADMIN_BASE_PATH } from "./src/lib/admin-routes";
import { withServerFn } from "./src/lib/server-action/next";

const require = createRequire(import.meta.url);

const appVersion = readAppVersion();
// `pnpm run build` loads this config with NODE_ENV=production; `next dev` keeps source maps.
const isProductionBuild = process.env.NODE_ENV === "production";
const STATIC_SHELL_CACHE_SECONDS = 365 * 24 * 60 * 60;
// `next dev` runs with NODE_ENV=development, so preview hosts can embed the dev
// server in an iframe. Production builds (build/start/deploy) let only the site
// itself and the Comwit console frame a page (scripts/frame-policy.mjs).
// Pages for signing in, paying, a signed-in account or managing the site are
// never framed by another origin, the console included. Add the path here when
// such a page gets a different address.
const SELF_ONLY_FRAME_PATHS = [ADMIN_BASE_PATH, "/login", "/signup", "/checkout", "/account"];
const frameProtectionHeaders = frameHeaderRules({
  development: process.env.NODE_ENV === "development",
  selfOnlyPaths: SELF_ONLY_FRAME_PATHS,
});

const nextConfig: NextConfig = {
  // Comwit Cloud's brrrd build adapter emits dist/brrrd. `next build` only saves its
  // input; `pnpm run build` then packages it in a fresh process to save memory.
  adapterPath: require.resolve("./scripts/brrrd-package.mjs"),
  // Keep libSQL's websocket implementation outside the server bundle. The
  // brrrd runtime loads it from the packaged node_modules tree.
  serverExternalPackages: ["@libsql/isomorphic-ws"],
  reactStrictMode: false,
  // `pnpm run build` type checks first in its own process (scripts/typecheck.mjs) and
  // stops on errors; Next's check inside `next build` would share the build's heap.
  typescript: { ignoreBuildErrors: true },
  deploymentId: appVersion,
  env: { NEXT_PUBLIC_COMWIT_APP_VERSION: appVersion },
  // Cache Components separates reusable static shells/RSC payloads from
  // request-time data. Partial Prefetching then fetches only the reusable shell.
  cacheComponents: true,
  partialPrefetching: true,
  // Allow previews on managed hosts other than localhost so the dev server does not
  // block cross-origin HMR, scripts, and other development resources.
  // '**' also matches nested subdomains such as a.b.mvpstar.net.
  allowedDevOrigins: [
    "**.comwit.io",
    "**.mvpstar.ai",
  ],
  experimental: {
    // The deploy server builds with about 4 GB of memory and starts clean every time.
    // It never reads the build cache back, and the compiling process keeps its memory
    // while workers start, so skip the cache, use one worker and emit no source maps.
    // With 340 screens the peak fell from 5.3 GB to about 3-4 GB.
    turbopackFileSystemCacheForBuild: false,
    cpus: 1,
    ...(isProductionBuild && {
      turbopackSourceMaps: false,
      turbopackInputSourceMaps: false,
      serverSourceMaps: false,
    }),
    // Reuse static RSC payloads for the lifetime of this deployment. Dynamic
    // payloads always revalidate, matching the service worker's cache boundary.
    staleTimes: {
      dynamic: 0,
      static: STATIC_SHELL_CACHE_SECONDS,
    },
    serverActions: {
      bodySizeLimit: "100mb", // Increase the default 1 MB limit to 100 MB for large image uploads.
    },
  },
  async headers() {
    return [
      ...frameProtectionHeaders,
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        source: "/version.json",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

export default withServerFn(nextConfig);
