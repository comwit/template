"use client";
import Link from "next/link";
import { siteInfo } from "@/lib/site-info";
import { sampleCourse } from "@/lib/course-mode";
import { siteText } from "@/lib/ui-text";
import { useUser } from "@/services/app/state/user";

/** 모든 수강생 화면 위에 놓이는 메뉴. 견본에서는 로그인 없이 내 강의실이 열린다. */
export function SiteHeader() {
  const me = useUser((state) => state.me.data);
  return (
    <header className="course-header">
      <Link href="/" className="course-wordmark">
        {siteInfo.name}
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
