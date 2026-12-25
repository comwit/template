"use client";
import Link from "next/link";
import { Suspense } from "react";
import { useMobile } from "@comwit/ui";
import { Recover } from "@/lib/components/recover";
import type { StorefrontView } from "@/lib/storefront";
import { AnnouncementBar } from "@/services/app/_components/announcement-bar";
import { useCatalog } from "@/services/app/state/catalog";

// Non-tab desktop routes have no mobile back bar. Keep their navigation in the group.
export function DesktopShopNavigation() {
  const { isMobile, detected } = useMobile();
  return detected && !isMobile ? <LateNavigation /> : null;
}

export function ShopHeader() {
  const { isMobile } = useMobile();
  return <StreamedNavigation showMenu={!isMobile} />;
}

/** 내용이 있을 때만 나오는 메뉴: 이름, 주소, `home.menus` 의 키. */
const CONTENT_MENU = [
  ["이벤트", "/events", "events"],
  ["매거진", "/magazine", "articles"],
] as const;

// 탭 화면의 머리글은 서버가 함께 그린다. 띠 안내, 가게 이름, 메뉴가 같은 경계 안에서 홈 정보를
// `.suspend()` 로 읽어야 서버가 보낸 HTML 과 브라우저의 첫 그림이 같다(`.load()` 와 섞으면 어긋난다).
// 홈 정보를 못 받아도 화면은 써야 하므로, 실패하면 이름과 콘텐츠 메뉴가 없는 머리글을 그린다.
function StreamedNavigation({ showMenu }: { showMenu: boolean }) {
  const plain = <Navigation home={null} showMenu={showMenu} />;
  return (
    <Recover fallback={plain}>
      <Suspense fallback={plain}>
        <Streamed showMenu={showMenu} />
      </Suspense>
    </Recover>
  );
}
function Streamed({ showMenu }: { showMenu: boolean }) {
  const home = useCatalog((s) => s.home.suspend()).data;
  return <Navigation home={home} showMenu={showMenu} />;
}

// 상세 화면의 PC 머리글은 화면 폭을 안 뒤 브라우저에서만 붙는다. 서버 HTML 과 맞출 것이 없으니
// 기다리지 않고 읽는다. 실패해도 오류를 올리지 않는다.
function LateNavigation() {
  const home = useCatalog((s) => s.home.load()).data;
  return <Navigation home={home} showMenu />;
}

function Navigation({
  home,
  showMenu,
}: {
  home: StorefrontView | null;
  showMenu: boolean;
}) {
  return (
    <>
      {/* 띠 안내는 보여 줄 것이 없으면 자리도 없다. */}
      {home && <AnnouncementBar items={home.announcements} />}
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
