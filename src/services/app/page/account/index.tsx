"use client";
import Link from "next/link";
import { useUser } from "@/services/app/state/user";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { Button } from "@/lib/components/ui/button";
import { sampleShop } from "@/lib/shop-mode";
export default function Account() {
  const user = useUser((s) => ({
    me: s.me.data,
    busy: s.isLoading,
    actions: s.actions,
  }));
  return (
    <AppScreen bar="tab" title="내 계정">
      <main className="shop-section">
        <h1 className="shop-page-title">내 계정</h1>
        {user.me ? (
          <div className="space-y-6">
            <p>{user.me.name}</p>
            <Button asChild>
              <Link href="/account/orders">주문 내역</Link>
            </Button>
            {sampleShop ? (
              <p className="text-body-sm text-soft-foreground">
                견본 상점이라 로그인 없이 볼 수 있어요. 주문은 이 브라우저에만
                남아요.
              </p>
            ) : (
              <Button
                variant="outline"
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
              <Link href="/login">로그인</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/signup">회원가입</Link>
            </Button>
          </div>
        )}
      </main>
    </AppScreen>
  );
}
