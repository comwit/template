"use client";

import Link from "next/link";
import { useUser } from "@/services/app/state/user";
import { Button } from "@/lib/components/ui/button";
import { sampleCourse } from "@/lib/course-mode";
import { siteText } from "@/lib/ui-text";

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
          <div className="flex flex-wrap gap-3">
            {(["my-courses", "my-products", "orders"] as const).map((page) => (
              <Button key={page} asChild variant="outline">
                <Link
                  href={
                    {
                      "my-courses": "/account/courses",
                      "my-products": "/account/products",
                      orders: "/account/orders",
                    }[page]
                  }
                >
                  {siteText.pages[page]}
                </Link>
              </Button>
            ))}
          </div>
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
    </main>
  );
}
