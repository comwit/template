import { PwaInstallCapture } from "@/lib/pwa";
export { pwaMetadata as metadata, pwaViewport as viewport } from "@/lib/pwa";

import { Suspense, type ReactNode } from "react";
import { hasDatabase } from "@/server/db";
import FirstScreen from "@/services/app/page/first-screen";
import { AppLayout } from "@/services/app/page/layout";

// 기본 세션이 확정될 때까지 셸과 children을 함께 기다린다.
export const instant = false;

export default function Layout({ children }: { children: ReactNode }) {
  // auth-setup 연결 전에도 유지: 기본 세션을 기다리는 최상단 경계는 빈 fallback을 쓴다.
  return (
    <Suspense fallback={null}>
      <Shop>{children}</Shop>
    </Suspense>
  );
}

// 새 프로젝트에는 아직 데이터베이스가 없고, 고객 화면은 모두 데이터베이스를 읽는다.
// 개발 서버에서는 연결되기 전까지 오류 대신 첫 화면을 보여 준다. 배포한 사이트는
// 그대로다: 데이터베이스 없이 배포되면 설정 오류이므로 숨기지 않는다.
function Shop({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "development" && !hasDatabase()) {
    return <FirstScreen />;
  }
  return (
    <>
      <PwaInstallCapture />
      <AppLayout>{children}</AppLayout>
    </>
  );
}
