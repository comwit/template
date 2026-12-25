/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Suspense, useState } from "react";
import DetailLayout from "@/app/(app)/(detail)/layout";
import { DetailScreen } from "@/lib/components/ui/app-screen";
import { Button } from "@/lib/components/ui/button";
import { expect, userEvent, waitFor, within } from "storybook/test";
import ProductDetail, {
  ProductDetailSkeleton,
} from "@/services/app/page/product-detail";
import Products from "@/services/app/page/products";
import { catalog } from "../mocks/app-api/catalog";
import { product, reviewExamples, sampleStore } from "../fixtures";

/** 정식 라우트 `products/[id]` 와 같은 경계: 상세 뼈대 fallback 안에서 뷰 하나가 `.suspend(id)` 한다. */
function Route({ productId }: { productId: string | undefined }) {
  return (
    <DetailLayout>
      <DetailScreen
        fallback="/products"
        title="상품"
        className="shop-product-screen"
      >
        <Suspense fallback={<ProductDetailSkeleton />}>
          <ProductDetail productId={productId} />
        </Suspense>
      </DetailScreen>
    </DetailLayout>
  );
}

/**
 * 목록 → 상세 소프트 내비를 실제 순서로 흉내 낸다. 목록 화면이 먼저 그려져 list 캐시를 채우고, 카드 클릭이 상세 라우트를
 * 마운트한다(라우터 이동만 막는다). store 에 직접 쓰는 것은 없다 — detail 의 `seed` 가 그 캐시에서 항목을 찾아 그려야 한다.
 */
const emptySearch = Promise.resolve({});
function FromList({ productId }: { productId: string }) {
  const [opened, setOpened] = useState(false);
  const [leaving, setLeaving] = useState(false);
  if (opened) {
    return (
      <>
        <Button onClick={() => setLeaving(true)} disabled={leaving}>
          뒤로가기 시작
        </Button>
        <Route productId={leaving ? undefined : productId} />
      </>
    );
  }
  return (
    <div
      onClickCapture={(event) => {
        if (!(event.target as HTMLElement).closest(".shop-product-grid a"))
          return;
        event.preventDefault();
        setOpened(true);
      }}
    >
      <Products searchParams={emptySearch} />
    </div>
  );
}

const meta = {
  id: "shop-product-detail",
  title: "쇼핑몰/상품 상세",
  component: Route,
  args: { productId: product.id },
  parameters: {
    layout: "fullscreen",
    nextjs: {
      appDirectory: true,
      navigation: { pathname: `/products/${product.id}` },
    },
  },
  tags: ["!autodocs"],
} satisfies Meta<typeof Route>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "직접 진입",
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByRole("heading", {
        name: product.name,
      }),
    ).toBeVisible();
  },
};

export const Sample: Story = {
  name: "상세페이지 본문과 옵션 사진",
  args: { productId: sampleStore.products[0].id },
  parameters: { apiMock: { data: sampleStore } },
};

/** 사진만 보기를 누르면 사진이 있는 리뷰만 남는다. */
export const WithReviews: Story = {
  name: "리뷰 걸러 보기",
  args: { productId: reviewExamples[0].productId },
  parameters: {
    apiMock: {
      data: {
        ...sampleStore,
        content: { ...sampleStore.content, reviews: reviewExamples },
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByText(reviewExamples[1].content);
    await userEvent.click(canvas.getByRole("button", { name: "사진 1" }));
    await waitFor(() =>
      expect(canvas.queryByText(reviewExamples[1].content)).toBeNull(),
    );
    await expect(canvas.getByText(reviewExamples[0].content)).toBeVisible();
  },
};

export const LongProduct: Story = {
  name: "긴 상품 설명 · 하단 구매 바",
  parameters: {
    apiMock: {
      data: {
        products: [
          { ...product, description: (product.description + "\n").repeat(60) },
        ],
      },
    },
  },
};

export const Loading: Story = {
  name: "목록 캐시 없는 소프트 내비",
  parameters: { apiMock: { mode: "loading" } },
};

export const Seeded: Story = {
  name: "목록에서 진입",
  // 상세 API 가 영원히 응답하지 않아도 목록 캐시의 seed 로 즉시 그려져야 한다. 목록 API 는 그대로 응답한다.
  beforeEach: () => {
    catalog.find.mockImplementation(() => new Promise(() => {}));
  },
  render: () => <FromList productId={product.id} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("link", { name: new RegExp(product.name) }),
    );
    const heading = await canvas.findByRole("heading", { name: product.name });
    await expect(heading).toBeVisible();
    // 상세 API 가 응답하지 않으니 seed 가 그린 부분 상태(`isPartial` → aria-busy)가 유지되어야 한다.
    await expect(heading.closest("main")).toHaveAttribute("aria-busy", "true");
    // seed 가 그린 뒤 커밋에서 전체 상세를 다시 받기 시작한다(여기서는 응답이 오지 않는다).
    await waitFor(() => expect(catalog.find).toHaveBeenCalledWith(product.id));
    // 상세 응답이 오기 전에 목록으로 돌아가면 라우트 ID가 먼저 사라진다.
    const back = canvas.getByRole("button", { name: "뒤로가기 시작" });
    await userEvent.click(back);
    await expect(back).toBeDisabled();
    await expect(heading).toBeVisible();
    await expect(heading.closest("main")).toHaveAttribute("aria-busy", "true");
    await expect(catalog.find).toHaveBeenCalledTimes(1);
  },
};

export const NotFound: Story = {
  name: "없는 상품",
  args: { productId: "0195aa00-0000-7000-8000-000000000000" },
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByRole("heading", {
        name: "상품을 찾을 수 없습니다",
      }),
    ).toBeVisible();
  },
};
