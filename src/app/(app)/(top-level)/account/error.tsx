"use client";

import { AppScreen } from "@/lib/components/ui/app-screen";
import { AccountError } from "@/services/app/page/account/account-error";

// 내 강의실은 `.suspend()` 로 읽는다. 캐시 없이 받은 오류는 이 경계가 그린다. 비로그인은 MemberOnly 가 먼저 안내한다.
export default function AccountErrorBoundary({ error }: { error: Error }) {
  return (
    <AppScreen>
      <AccountError error={error} />
    </AppScreen>
  );
}
