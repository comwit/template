import type { ReactNode } from "react";

import { DetailScreen } from "@/lib/components/ui/app-screen";

// 강의실은 이 레이아웃이 화면 하나다. 레슨을 바꿔도 화면이 다시 들어오지 않고 영상만 바뀐다. 아래 페이지는 screen 을 그리지 않는다.
export default function LearnLayout({ children }: { children: ReactNode }) {
  return <DetailScreen fallback="/account/courses">{children}</DetailScreen>;
}
