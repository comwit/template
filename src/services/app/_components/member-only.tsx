"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { siteText } from "@/lib/ui-text";
import { Button } from "@/lib/components/ui/button";
import { useUser } from "@/services/app/state/user";

/** 로그인해야 볼 수 있는 목록을 감싼다. 로그인하지 않았으면 목록을 부르지 않고 로그인 단추를 보여 준다. */
export function MemberOnly({ children }: { children: ReactNode }) {
  const me = useUser((state) => state.me.data);
  if (me) return children;
  return (
    <div className="mt-6 flex flex-col items-start gap-4">
      <p className="text-body text-soft-foreground">로그인하면 볼 수 있어요.</p>
      <Button asChild>
        <Link href="/login">{siteText.pages.login}</Link>
      </Button>
    </div>
  );
}
