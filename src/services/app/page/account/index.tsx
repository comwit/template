"use client";

import Link from "next/link";
import { ChevronRightIcon } from "@comwit/ui/icons";
import { useUser } from "@/services/app/state/user";
import { Button } from "@/lib/components/ui/button";
import { sampleCourse } from "@/lib/course-mode";
import { siteText } from "@/lib/ui-text";

/** `open` 은 로그인하지 않아도 나온다. */
const LINKS = [
  { page: "my-courses", href: "/account/courses", open: false },
  { page: "my-products", href: "/account/products", open: false },
  { page: "orders", href: "/account/orders", open: false },
  { page: "notices", href: "/notices", open: true },
] as const;

// useUser 의 me 는 레이아웃 셸이 받은 값을 읽기만 한다(선택자에서 load 호출 금지).
export default function Account() {
  const user = useUser((state) => ({
    me: state.me.data,
    busy: state.isLoading,
    actions: state.actions,
  }));
  return (
    <main className="course-narrow">
      <h1 className="course-title">{siteText.pages.account}</h1>
      {user.me ? (
        <div className="space-y-6">
          <p className="text-body">{user.me.name}</p>
          {sampleCourse ? (
            <p className="text-body-sm text-soft-foreground">
              견본 플랫폼이라 로그인 없이 볼 수 있어요. 신청과 진도는 이
              브라우저에만 남아요.
            </p>
          ) : (
            <Button
              variant="ghost"
              disabled={user.busy}
              onClick={() => void user.actions.signOut()}
            >
              로그아웃
            </Button>
          )}
        </div>
      ) : (
        <div className="flex gap-3">
          <Button asChild>
            <Link href="/login">{siteText.pages.login}</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/signup">{siteText.pages.signup}</Link>
          </Button>
        </div>
      )}
      <nav aria-label="내 메뉴" className="course-rows">
        {LINKS.filter((link) => user.me || link.open).map((link) => (
          <Link key={link.href} href={link.href}>
            {siteText.pages[link.page]}
            <ChevronRightIcon aria-hidden="true" />
          </Link>
        ))}
      </nav>
    </main>
  );
}
