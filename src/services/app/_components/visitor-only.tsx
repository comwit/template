"use client";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { sampleCourse } from "@/lib/course-mode";

const subscribe = () => () => {};

/**
 * 견본 플랫폼의 신청·진도는 방문자의 브라우저에만 있어 서버가 그릴 수 없다.
 * 견본에서는 감싼 화면을 브라우저에서만 그리고, 실제 플랫폼에서는 그대로 통과시킨다.
 */
export function VisitorOnly({ children }: { children: ReactNode }) {
  const browser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return !sampleCourse || browser ? children : null;
}

/** 서버가 그린 공개 상세에 브라우저의 수강 여부를 반영한다. 실제 플랫폼에서는 아무 일도 하지 않는다. */
export function useVisitorRefresh(refresh: () => unknown, key: unknown) {
  useEffect(() => {
    if (sampleCourse) void refresh();
    // 화면이 바뀔 때 한 번만 다시 받는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
