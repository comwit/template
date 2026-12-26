"use client";
import Link from "next/link";
import { siteInfo } from "@/lib/site-info";
import { sampleCourse } from "@/lib/course-mode";
import { siteText } from "@/lib/ui-text";
import { cn } from "@/lib/utils/cn";
import { useUser } from "@/services/app/state/user";

/**
 * 머리글. 넓은 화면에서는 모든 메뉴가 나오고, 휴대폰에서는 이름과 공지만 남는다(나머지는 하단 탭에 있다).
 * 상세와 입구 화면은 휴대폰에서 뒤로 가기 막대를 쓰므로 `desktopOnly` 로 둔다.
 * 서버가 그린 그대로 쓰도록 화면 폭은 globals.css 로만 가른다. 견본에서는 로그인 없이 내 강의실이 열린다.
 */
export function SiteHeader({ desktopOnly }: { desktopOnly?: boolean }) {
  const me = useUser((state) => state.me.data);
  return (
    <header
      className={cn("course-header", desktopOnly && "course-desktop-only")}
    >
      <Link href="/" className="course-wordmark">
        {siteInfo.name}
      </Link>
      <Link href="/notices" className="course-header-notices">
        {siteText.pages.notices}
      </Link>
      <nav aria-label="주요 메뉴">
        <Link href="/courses">강의</Link>
        <Link href="/products">자료</Link>
        <Link href="/notices">{siteText.pages.notices}</Link>
        {me ? (
          <Link href="/account/courses">{siteText.pages["my-courses"]}</Link>
        ) : null}
        {sampleCourse ? null : (
          <Link href={me ? "/account" : "/login"}>
            {me ? siteText.pages.account : siteText.pages.login}
          </Link>
        )}
      </nav>
    </header>
  );
}
