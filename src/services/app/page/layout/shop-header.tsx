"use client";
import Link from "next/link";
import { useMobile } from "@comwit/ui";
import { useCatalog } from "@/services/app/state/catalog";
export function ShopHeader() {
  const { isMobile } = useMobile();
  const home = useCatalog((s) => s.home.load()).data;
  return (
    <header className="shop-header">
      <Link href="/" className="shop-wordmark">
        {home?.name ?? "홈"}
      </Link>
      {!isMobile && (
        <nav aria-label="쇼핑 메뉴">
          <Link href="/products">전체 상품</Link>
          <Link href="/cart">장바구니</Link>
          <Link href="/account">내 계정</Link>
        </nav>
      )}
    </header>
  );
}
