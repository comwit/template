import type { ReactNode } from "react";

import { TabShell } from "@/lib/components/ui/app-shell";
import { SiteHeader } from "@/services/app/_components/site-header";
import { PwaInstallBanner } from "@/services/app/page/layout/pwa-install-banner";

/**
 * (top-level) 에는 하단 탭으로 가는 화면만 둔다. 탭마다 이 폴더에 page.tsx 가 있고
 * services/app/page/layout/app-tabs.ts 에 한 줄이 있다. 나머지 화면은 (detail) 이나 (entry) 에 둔다.
 *
 * <TabShell> 은 탭 화면과 탭 막대를 함께 감싼 전환 경계 하나다. 탭 → 탭은 화면만 바뀌고 막대는 남는다.
 * 탭 → 상세는 이 그룹이 통째로 나가고, 뒤로 가면 상태 그대로 돌아온다. `@modal` 슬롯 말고는 밖에 아무것도 두지 않는다.
 * `top` 도 같은 경계 안이라 설치 안내와 머리글이 상세로 갈 때 함께 나간다. <AppShell top> 으로 옮기지 않는다.
 */
export default function TopLevelLayout({ children }: { children: ReactNode }) {
  return (
    <TabShell
      top={
        <>
          <PwaInstallBanner />
          <SiteHeader />
        </>
      }
    >
      {children}
    </TabShell>
  );
}
