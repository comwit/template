/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Suspense } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import TopLevelLayout from "@/app/(app)/(top-level)/layout";
import DetailLayout from "@/app/(app)/(detail)/layout";
import { DetailScreen } from "@/lib/components/ui/app-screen";
import Events from "@/services/app/page/events";
import EventDetail from "@/services/app/page/event-detail";
import { sampleStore } from "../fixtures";

const detail = (slug: string) => {
  const Screen = () => (
    <DetailLayout>
      <DetailScreen fallback="/events" title="이벤트">
        <Suspense fallback={<p role="status">불러오는 중…</p>}>
          <EventDetail slug={slug} />
        </Suspense>
      </DetailScreen>
    </DetailLayout>
  );
  return Screen;
};

const meta = {
  id: "shop-events",
  title: "쇼핑몰/이벤트",
  parameters: {
    nextjs: { appDirectory: true, navigation: { pathname: "/events" } },
    apiMock: { data: sampleStore },
  },
  render: () => (
    <TopLevelLayout>
      <Events />
    </TopLevelLayout>
  ),
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "목록" };
export const Detail: Story = {
  name: "상세에서 쿠폰 받기",
  render: detail("hello"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "쿠폰 받기" }),
    );
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "받았어요" })).toBeDisabled(),
    );
  },
};
export const Ended: Story = {
  name: "끝난 이벤트",
  render: detail("desk-week"),
};
export const NotFound: Story = {
  name: "없는 주소",
  render: detail("nothing"),
};
export const Empty: Story = {
  name: "이벤트 없음",
  parameters: { apiMock: { mode: "empty" } },
};
