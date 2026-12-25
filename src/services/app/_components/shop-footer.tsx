"use client";
import Link from "next/link";
import { shopInfo } from "@/lib/shop-info";
import { sampleShop } from "@/lib/shop-mode";
import { useCatalog } from "@/services/app/state/catalog";

/** 내용이 있을 때만 나온다: 이름, 주소, `home.menus` 의 키. */
const LINKS = [
  ["이벤트", "/events", "events"],
  ["매거진", "/magazine", "articles"],
  ["공지", "/notices", "notices"],
  ["자주 묻는 것", "/faq", "faqs"],
] as const;

/** 가게 정보. 내용은 `src/lib/shop-info.ts` 에서 고친다. */
export function ShopFooter() {
  const menus = useCatalog((s) => s.home).data?.menus;
  const links = LINKS.filter(([, , menu]) => menus?.[menu]);
  return (
    <footer className="shop-footer">
      {links.length > 0 && (
        <nav aria-label="안내">
          {links.map(([name, href]) => (
            <Link key={href} href={href}>
              {name}
            </Link>
          ))}
        </nav>
      )}
      <strong>{shopInfo.name}</strong>
      <p>
        {shopInfo.company} · 대표 {shopInfo.owner} · 사업자등록번호{" "}
        {shopInfo.businessNumber} · 통신판매업 {shopInfo.mailOrderNumber}
        <br />
        {[shopInfo.address, shopInfo.hours, shopInfo.phone, shopInfo.email]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {sampleShop && <p>견본 상점이에요. 실제로 주문되거나 결제되지 않아요.</p>}
    </footer>
  );
}
