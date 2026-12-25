import { createElement as h, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { product } from "@/stories/fixtures";
import { AppLayoutClient } from "@/services/app/page/layout/client";
import TopLevelLayout from "@/app/(app)/(top-level)/layout";
import DetailLayout from "@/app/(app)/(detail)/layout";
import EntryLayout from "@/app/(app)/(entry)/layout";
import CheckoutLayout from "@/app/(app)/checkout/layout";
import { DetailScreen } from "@/lib/components/ui/app-screen";
import ProductDetail from "@/services/app/page/product-detail";

const viewport = vi.hoisted(() => ({ isMobile: true, detected: true }));
vi.mock("@comwit/ui", async (load) => ({
  ...(await load<typeof import("@comwit/ui")>()),
  useMobile: () => viewport,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ back() {}, replace() {} }),
  usePathname: () => "/products",
  useSelectedLayoutSegments: () => ["(top-level)", "products"],
}));
vi.mock("@ssgoi/react", () => ({
  Ssgoi: ({ children }: { children: ReactNode }) => children,
  SsgoiPageBoundary: "div",
}));
vi.mock("@/services/app/state/user", () => ({
  useUser: Object.assign(() => null, { hydrate() {} }),
}));
vi.mock("@/services/app/state/reviews", () => ({
  useReviews: () => ({ summary: { data: null }, list: {} }),
}));
vi.mock("@/services/app/state/cart", () => ({ useCart: () => ({}) }));
vi.mock("@/services/app/state/catalog", () => ({
  useCatalog: () => ({
    data: { name: "Store", sections: [], announcements: [], menus: {} },
    detail: { data: product },
  }),
}));

function renderGroup(
  Layout: (props: { children: ReactNode }) => ReactNode,
  children: ReactNode,
) {
  return renderToStaticMarkup(
    h(AppLayoutClient, {
      initialUser: null,
      children: h(Layout, { children }),
    }),
  );
}

function detail() {
  return renderGroup(
    DetailLayout,
    h(DetailScreen, {
      fallback: "/products",
      title: "상품",
      className: "shop-product-screen",
      children: h(ProductDetail, { productId: product.id }),
    }),
  );
}

it("moves the store header with the tab group and leaves a single reveal bar on details", () => {
  viewport.isMobile = true;
  const tabs = renderGroup(TopLevelLayout, "list");
  expect(tabs).not.toContain('data-slot="app-shell-top"');
  expect(tabs).toMatch(
    /tab-shell-top.*shop-header.*tab-shell-pages.*bottom-nav/,
  );
  for (const html of [
    detail(),
    renderGroup(EntryLayout, "login"),
    renderGroup(CheckoutLayout, "order"),
  ]) {
    expect(html).not.toContain("shop-header");
    expect(html).not.toContain('data-slot="bottom-nav"');
  }
  const html = detail();
  expect(html.match(/data-slot="app-bar"/g)).toHaveLength(1);
  expect(html).toContain('data-behavior="reveal"');
  expect(html).toMatch(/<\/section><div class="shop-buy-bar">/);
  expect(html).toContain("옵션 선택");
});

it("keeps desktop navigation and inline purchase options without mobile controls", () => {
  viewport.isMobile = false;
  const html = detail();
  expect(html).toContain('aria-label="쇼핑 메뉴"');
  expect(html).toContain('class="shop-options"');
  expect(html).not.toContain('class="shop-buy-bar"');
  expect(html).not.toContain('data-slot="app-bar"');
  expect(renderGroup(TopLevelLayout, "products")).not.toContain(
    'data-slot="bottom-nav"',
  );
});
