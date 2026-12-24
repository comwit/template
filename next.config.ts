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
  // generateMetadata 가 데이터를 읽는 화면(강의 상세 등)은 메타데이터가 스트리밍된다. 카카오톡(kakaotalk-scrap)·
  // 다음(Daum)·네이버(Yeti)는 Next 기본 봇 목록에 없어 og 태그가 <head> 밖으로 나가므로 기본 목록에 더해 차단 렌더를 받게 한다.
  htmlLimitedBots:
    /kakaotalk-scrap|Daum|Yeti|[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|googleweblight/i,
  partialPrefetching: true,
  // 프리뷰가 localhost가 아닌 다른 호스트(관리형 환경 도메인)로 열릴 때, dev 서버가
  // HMR·스크립트 등 dev 리소스 요청을 cross-origin으로 차단하는 문제를 방지한다.
  // '**'는 중첩 서브도메인(a.b.mvpstar.net 등)까지 매칭한다.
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
    // 서비스 레이아웃의 클라이언트 셸이 세션을 `.suspend()`로 받으므로 암묵 instant 검증이
    // 하위 페이지마다 "Could not validate instant" 경고를 낸다. `instant`를 명시한 세그먼트만 검증한다.
    instantInsights: {
      validationLevel: "manual-warning",
    },
    // Reuse static RSC payloads for the lifetime of this deployment. Dynamic
    // payloads always revalidate, matching the service worker's cache boundary.
    staleTimes: {
      dynamic: 0,
      static: STATIC_SHELL_CACHE_SECONDS,
    },
    serverActions: {
      bodySizeLimit: "100mb", // 기본값 1mb에서 100mb로 증가 (대용량 이미지 업로드 등을 위해)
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
