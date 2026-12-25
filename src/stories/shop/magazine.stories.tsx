/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Suspense } from "react";
import TopLevelLayout from "@/app/(app)/(top-level)/layout";
import DetailLayout from "@/app/(app)/(detail)/layout";
import { DetailScreen } from "@/lib/components/ui/app-screen";
import Magazine from "@/services/app/page/magazine";
import ArticleDetail from "@/services/app/page/article-detail";
import { sampleStore } from "../fixtures";

const detail = (slug: string) => {
  const Screen = () => (
    <DetailLayout>
      <DetailScreen fallback="/magazine" title="매거진">
        <Suspense fallback={<p role="status">불러오는 중…</p>}>
          <ArticleDetail slug={slug} />
        </Suspense>
      </DetailScreen>
    </DetailLayout>
  );
  return Screen;
};

const meta = {
  id: "shop-magazine",
  title: "쇼핑몰/매거진",
  parameters: {
    nextjs: { appDirectory: true, navigation: { pathname: "/magazine" } },
    apiMock: { data: sampleStore },
  },
  render: () => (
    <TopLevelLayout>
      <Magazine />
    </TopLevelLayout>
  ),
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "목록" };
export const Detail: Story = {
  name: "글",
  render: detail("choose-a-mug"),
};
export const Empty: Story = {
  name: "글 없음",
  parameters: { apiMock: { mode: "empty" } },
};
