/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, userEvent, within, waitFor } from "storybook/test";
import TopLevelLayout from "@/app/(app)/(top-level)/layout";
import Products from "@/services/app/page/products";
import { product } from "../fixtures";
import { catalog } from "../mocks/app-api/catalog";

const first = {
  id: "0195aa00-aaaa-7000-8000-000000000001",
  name: "상의",
  slug: "tops",
};
const second = {
  id: "0195aa00-aaaa-7000-8000-000000000002",
  name: "하의",
  slug: "bottoms",
};
const pants = {
  ...product,
  id: "0195aa00-aaaa-7000-8000-000000000003",
  name: "코튼 팬츠",
  slug: "cotton-pants",
  categoryId: second.id,
};
const data = {
  categories: [first, second],
  products: [{ ...product, categoryId: first.id }, pants],
};

// Feed the real list the next page's searchParams when its category link is clicked.
function FilterRoute() {
  const [params, setParams] = useState(() =>
    Promise.resolve({ category: first.id, search: "코튼" }),
  );
  return (
    <TopLevelLayout>
      <div
        onClickCapture={(e) => {
          const link = (e.target as HTMLElement).closest<HTMLAnchorElement>(
            ".shop-filters a",
          );
          if (!link) return;
          e.preventDefault();
          const next = new URL(link.href).searchParams;
          setParams(
            Promise.resolve({
              category: next.get("category") ?? "",
              search: next.get("search") ?? "",
            }),
          );
        }}
      >
        <Products searchParams={params} />
      </div>
    </TopLevelLayout>
  );
}
const meta = {
  id: "shop-products",
  title: "쇼핑몰/상품 목록",
  parameters: {
    nextjs: { appDirectory: true, navigation: { pathname: "/products" } },
    apiMock: { data },
  },
  render: () => <FilterRoute />,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Categories: Story = {
  name: "검색 조건을 유지한 카테고리 변경",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByText(product.name);
    const next = canvas.getByRole("link", { name: second.name });
    await expect(next).toHaveAttribute(
      "href",
      "/products?category=" +
        second.id +
        "&search=" +
        encodeURIComponent("코튼"),
    );
    await userEvent.click(next);
    await expect(await canvas.findByText(pants.name)).toBeVisible();
    await expect(canvas.getByRole("textbox")).toHaveValue("코튼");
    await expect(canvas.queryByText(product.name)).toBeNull();
  },
};
export const PendingCategory: Story = {
  name: "새 카테고리 응답 대기",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByText(product.name);
    catalog.findAll.mockImplementationOnce(() => new Promise(() => {}));
    await userEvent.click(canvas.getByRole("link", { name: second.name }));
    await waitFor(() =>
      expect(canvas.getByRole("link", { name: second.name })).toHaveAttribute(
        "aria-current",
        "page",
      ),
    );
    await expect(canvas.queryByText(product.name)).toBeNull();
    await expect(
      canvasElement.querySelector('.shop-product-grid[aria-busy="true"]'),
    ).toBeVisible();
  },
};
