import { PwaInstallCapture } from "@/lib/pwa";
export { pwaMetadata as metadata, pwaViewport as viewport } from "@/lib/pwa";

import { Suspense } from "react";
import { AppLayout } from "@/services/app/page/layout";

// 기본 세션이 확정될 때까지 셸과 children을 함께 기다린다.
export const instant = false;

export default function Layout({ children }: { children: React.ReactNode }) {
  // auth-setup 연결 전에도 유지: 기본 세션을 기다리는 최상단 경계는 빈 fallback을 쓴다.
  // 설치 이벤트 스크립트는 이 경계 밖에 둔다. 안에 두면 스트리밍 HTML 에서 빠져 하이드레이션이 어긋난다.
  return (
    <>
      <PwaInstallCapture />
      <Suspense fallback={null}>
        <AppLayout>{children}</AppLayout>
      </Suspense>
    </>
  );
}
