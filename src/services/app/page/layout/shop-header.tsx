"use client";
import Link from "next/link";
import { Suspense } from "react";
import { useMobile } from "@comwit/ui";
import { AnnouncementBar } from "@/services/app/_components/announcement-bar";
import { useCatalog } from "@/services/app/state/catalog";

// Non-tab desktop routes have no mobile back bar. Keep their navigation in the group.
export function DesktopShopNavigation() {
  const { isMobile, detected } = useMobile();
  return detected && !isMobile ? <StoreNavigation showMenu /> : null;
}

export function ShopHeader() {
  const { isMobile } = useMobile();
  return <StoreNavigation showMenu={!isMobile} />;
}

/** 내용이 있을 때만 나오는 메뉴: 이름, 주소, `home.menus` 의 키. */
const CONTENT_MENU = [
  ["이벤트", "/events", "events"],
  ["매거진", "/magazine", "articles"],
] as const;

function StoreNavigation({ showMenu }: { showMenu: boolean }) {
  const home = useCatalog((s) => s.home.load()).data;
  return (
    <>
      {/* 띠 안내는 보여 줄 것이 없으면 자리도 없다. */}
      <Suspense fallback={null}>
        <AnnouncementBar />
      </Suspense>
      <header className="shop-header">
        <Link href="/" className="shop-wordmark">
          {home?.name ?? "홈"}
        </Link>
        {showMenu && (
          <nav aria-label="쇼핑 메뉴">
            <Link href="/products">전체 상품</Link>
            {CONTENT_MENU.filter(([, , menu]) => home?.menus[menu]).map(
              ([name, href]) => (
                <Link key={href} href={href}>
                  {name}
                </Link>
              ),
            )}
            <Link href="/cart">장바구니</Link>
            <Link href="/account">내 계정</Link>
          </nav>
        )}
      </header>
    </>
  );
}
