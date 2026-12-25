/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Suspense } from "react";
import DetailLayout from "@/app/(app)/(detail)/layout";
import { DetailScreen } from "@/lib/components/ui/app-screen";
import Faq from "@/services/app/page/faq";
import NoticeDetail from "@/services/app/page/notice-detail";
import Notices from "@/services/app/page/notices";
import { sampleStore } from "../fixtures";

const screen = (page: React.ReactNode, title: string) => (
  <DetailLayout>
    <DetailScreen fallback="/account" title={title}>
      <Suspense fallback={<p role="status">불러오는 중…</p>}>{page}</Suspense>
    </DetailScreen>
  </DetailLayout>
);

const meta = {
  id: "shop-notices",
  title: "쇼핑몰/공지와 자주 묻는 것",
  parameters: {
    nextjs: { appDirectory: true, navigation: { pathname: "/notices" } },
    apiMock: { data: sampleStore },
  },
  render: () => screen(<Notices />, "공지"),
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "공지 목록" };
export const Notice: Story = {
  name: "공지",
  render: () => screen(<NoticeDetail id="delivery" />, "공지"),
};
export const Questions: Story = {
  name: "자주 묻는 것",
  render: () => screen(<Faq />, "자주 묻는 것"),
};
export const Empty: Story = {
  name: "공지 없음",
  parameters: { apiMock: { mode: "empty" } },
};
