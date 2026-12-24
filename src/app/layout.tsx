import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import localFont from "next/font/local";
import "./globals.css";
// Client Component SSR의 `.suspend()` queryFn이 Server Function을 같은 요청 scope로 실행하게 한다.
import "@/lib/server-action/ssr-bridge";
import { config } from "@/server/config";
import { siteInfo } from "@/lib/site-info";
import { RootLayout } from "@/lib/layout";
import { ReactGrabInit } from "@/lib/components/react-grab-init";
import { SandboxBridge } from "@/lib/components/sandbox-bridge";
import { ServiceWorkerRegister } from "@/lib/components/service-worker-register";

const pretendard = localFont({
  src: "./fonts/PretendardVariable.woff2",
  display: "swap",
  weight: "45 920",
  variable: "--font-pretendard",
});

// Set maximum execution time for server actions and routes (5 minutes)
export const maxDuration = 300;

// Viewport settings - prevent zoom on mobile input focus
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

/**
 * 이름과 소개는 `src/lib/site-info.ts` 에서 고친다. 공유 이미지 주소는 `config.SITE_URL` 을 기준으로 만들고,
 * 요청 데이터를 읽지 않아 정적 App Shell 에 들어간다. 공유 이미지·사이트맵은 `seo-optimize` 스킬이 더한다.
 */
export const metadata: Metadata = {
  ...(config.SITE_URL ? { metadataBase: new URL(config.SITE_URL) } : {}),
  title: { default: siteInfo.name, template: `%s | ${siteInfo.name}` },
  description: siteInfo.description,
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    title: siteInfo.name,
    description: siteInfo.description,
    siteName: siteInfo.name,
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // 폰트 변수는 <html>에 둔다. :root 의 --font-sans/--display-font 가 이 변수를 읽어야 제목·본문 서체가 적용된다.
    // 서체는 로컬 파일만 쓴다(next/font/google 은 빌드·dev 에서 네트워크를 타서 타임아웃이 난다).
    <html lang="ko" className={pretendard.variable}>
      <body className="antialiased">
        <RootLayout>
          {/* 전역 동적 경계 — 서비스 레이아웃·페이지가 요청 시점 데이터를 읽어도 정적 셸이 깨지지 않게 한다. */}
          <Suspense fallback={null}>{children}</Suspense>
        </RootLayout>
        <ReactGrabInit />
        <SandboxBridge />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
