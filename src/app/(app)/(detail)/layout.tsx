import type { ReactNode } from "react";

import { AppGroupLayout } from "@/lib/components/ui/app-group-layout";
import { SiteHeader } from "@/services/app/_components/site-header";

/**
 * (detail) 은 뒤로 가기로 쌓이는 화면이다. 탭 막대 없이 화면을 다 쓴다. 탭에서 상세를 열면 이 그룹이 들어오고,
 * 상세 → 상세는 각 페이지의 DetailScreen 만 바뀐다. 이 경계를 맨 위에 둔다(src/app/.ai.md).
 */
export default function DetailLayout({ children }: { children: ReactNode }) {
  return (
    <AppGroupLayout>
      <SiteHeader desktopOnly />
      {children}
    </AppGroupLayout>
  );
}
