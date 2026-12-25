import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import type { StorefrontView } from "@/lib/storefront";
import { sampleData } from "@/lib/sample-shop";
import { storefrontText } from "@/lib/ui-text";

const empty: StorefrontView = {
  name: "Shop",
  banners: [],
  sections: [],
  categories: [],
  announcements: [],
  menus: {
    events: false,
    articles: false,
    notices: false,
    faqs: false,
    coupons: false,
  },
};
const state = vi.hoisted(() => ({ home: null as unknown }));
const show = (home: Partial<StorefrontView>) => {
  state.home = { ...empty, ...home };
};
vi.mock("@/services/app/state/catalog", () => ({
  useCatalog: (select: (state: unknown) => unknown) => {
    const home = { data: state.home };
    return select({
      home: { ...home, suspend: () => home, load: () => home },
    });
  },
}));
vi.mock("@comwit/ui", async (load) => ({
  ...(await load<typeof import("@comwit/ui")>()),
  useMobile: () => ({ isMobile: false, detected: true }),
}));
import { HomeContent } from "@/services/app/page/home/content";
import { ShopHeader } from "@/services/app/page/layout/shop-header";

beforeEach(() => show({}));
const home = () => renderToStaticMarkup(createElement(HomeContent));
const header = () => renderToStaticMarkup(createElement(ShopHeader));

it("puts administrator banners before the real shopping content and omits the banner container when absent", () => {
  const banner = {
    image: { url: "/test-banner.webp", width: 1200, height: 600 },
    alt: "Registered banner",
    href: "/products",
    enabled: true,
  };
  const categories = [
    {
      id: "category",
      name: "Registered category",
      slug: "category",
      image: null,
    },
  ];
  show({
    banners: [banner],
    categories,
    sections: [{ type: "banners" }, { type: "categories" }],
  });
  const html = home();
  expect(html.indexOf('aria-label="스토어 배너"')).toBeLessThan(
    html.indexOf('aria-label="상품 카테고리"'),
  );
  expect(html).toContain('alt="Registered banner"');
  expect(html).toContain('href="/products"');
  show({ categories, sections: [{ type: "categories" }] });
  const plain = home();
  expect(plain).not.toContain("shop-banners");
  expect(plain).not.toContain("<img");
});

it("draws the sample home in today's order with the event below the products", () => {
  state.home = sampleData.home;
  const html = home();
  const order = [
    "스토어 배너",
    "상품 카테고리",
    ...sampleData.home.sections.flatMap((section) =>
      section.type === "products" && section.title ? [section.title] : [],
    ),
    storefrontText.newArrivals,
    ">이벤트<",
    "사업자등록번호",
  ].map((text) => html.indexOf(text));
  expect(order).not.toContain(-1);
  expect(order).toEqual([...order].sort((a, b) => a - b));
  // 견본에 없는 매거진과 리뷰는 자리도 없다.
  expect(html).not.toContain(">매거진<");
  expect(html).not.toContain(">리뷰<");
  expect(html).not.toContain('href="/magazine"');
});

it("leaves no strip, menu, section or footer link when a shop has no content", () => {
  const nothing = home() + header();
  for (const text of ["shop-strip", "/events", "/magazine", "/notices", "/faq"])
    expect(nothing).not.toContain(text);
  expect(nothing).toContain("전체 상품");

  show({
    announcements: [{ text: "무료배송", href: "" }],
    menus: { ...empty.menus, events: true, faqs: true },
  });
  const html = home() + header();
  expect(html).toContain("shop-strip");
  expect(html).toContain("무료배송");
  expect(html).toContain('href="/events"');
  expect(html).toContain('href="/faq"');
  expect(html).not.toContain('href="/magazine"');
  expect(html).not.toContain('href="/notices"');
});
