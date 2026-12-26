import type { ReactNode } from "react";

import { AppGroupLayout } from "@/lib/components/ui/app-group-layout";
import { SiteHeader } from "@/services/app/_components/site-header";

/** (entry) 는 로그인, 가입, 수강 신청처럼 잠깐 들렀다 나오는 화면이다. 휴대폰에서는 탭 막대와 메뉴가 없다. */
export default function EntryLayout({ children }: { children: ReactNode }) {
  return (
    <AppGroupLayout>
      <SiteHeader desktopOnly />
      {children}
    </AppGroupLayout>
  );
}
