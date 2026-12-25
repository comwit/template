/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import Home from "@/services/app/page/home";
import TopLevelLayout from "@/app/(app)/(top-level)/layout";
import { emptyStorefront, homeSection } from "@/lib/storefront";
import { product, reviewExamples, sampleStore } from "../fixtures";
const meta = {
  title: "쇼핑몰/홈",
  parameters: { nextjs: { navigation: { pathname: "/" } } },
  render: () => (
    <TopLevelLayout>
      <Home />
    </TopLevelLayout>
  ),
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Sample: Story = {
  name: "견본 상점",
  parameters: { apiMock: { data: sampleStore } },
};
export const ProductsOnly: Story = { name: "배너 없음 · 실제 상품" };
export const ManagedCollection: Story = {
  name: "관리자 진열",
  parameters: {
    apiMock: {
      data: {
        storefront: {
          ...emptyStorefront(),
          collections: [
            { title: "관리자가 등록한 진열", productIds: [product.id] },
          ],
        },
      },
    },
  },
};
/** 순서를 바꾸고, 끄고, 대표 리뷰를 건 홈. */
export const ArrangedSections: Story = {
  name: "관리자가 정한 홈 구성",
  parameters: {
    apiMock: {
      data: {
        ...sampleStore,
        storefront: {
          ...sampleStore.storefront,
          sections: [
            homeSection("events", { title: "THIS WEEK" }),
            homeSection("products", { title: "NEW IN", source: "new" }),
            homeSection("reviews"),
            homeSection("articles", { enabled: false }),
          ],
        },
        content: { ...sampleStore.content, reviews: reviewExamples },
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole("heading", { name: "THIS WEEK" });
    const titles = canvas
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    await expect(titles).toEqual(["THIS WEEK전체 보기", "NEW IN", "리뷰"]);
  },
};
export const Empty: Story = {
  name: "등록 콘텐츠 없음",
  parameters: { apiMock: { mode: "empty" } },
};
export const Loading: Story = {
  name: "불러오는 중",
  parameters: { apiMock: { mode: "loading" } },
};

function exampleBanner(alt: string, color: string, href: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400"><rect width="1200" height="400" fill="${color}"/><text x="600" y="225" fill="white" text-anchor="middle" font-size="72">${alt}</text></svg>`;
  return {
    alt,
    href,
    enabled: true,
    image: {
      url: "data:image/svg+xml," + encodeURIComponent(svg),
      width: 1200,
      height: 400,
    },
  };
}
export const ManagedBanners: Story = {
  name: "관리자 배너 순서와 노출",
  parameters: {
    apiMock: {
      data: {
        storefront: {
          ...emptyStorefront(),
          banners: [
            exampleBanner("첫 배너", "#354a63", "/products"),
            {
              ...exampleBanner("비공개 배너", "#323232", "/products"),
              enabled: false,
            },
            exampleBanner("두 번째 배너", "#455749", "/products/" + product.id),
          ],
        },
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const region = within(
      await canvas.findByRole("region", { name: "스토어 배너" }),
    );
    await expect(region.getAllByRole("img")).toHaveLength(2);
    await expect(region.queryByAltText("비공개 배너")).toBeNull();
    await userEvent.click(region.getByRole("button", { name: "다음 배너" }));
    await expect(await region.findByText("2 / 2")).toBeVisible();
    await expect(
      region.getByRole("link", { name: "두 번째 배너" }),
    ).toHaveAttribute("href", "/products/" + product.id);
  },
};
