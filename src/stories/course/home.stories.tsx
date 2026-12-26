/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import Home from "@/services/app/page/home";
import TopLevelLayout from "@/app/(app)/(top-level)/layout";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { sampleStore } from "../fixtures";

const meta = {
  id: "course-home",
  title: "강의/홈",
  parameters: {
    layout: "fullscreen",
    nextjs: { appDirectory: true, navigation: { pathname: "/" } },
  },
  render: () => (
    <TopLevelLayout>
      <AppScreen>
        <Home />
      </AppScreen>
    </TopLevelLayout>
  ),
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Sample: Story = {
  name: "견본 플랫폼",
  parameters: { apiMock: { data: sampleStore } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // 견본의 배너 수와 글에 기대지 않는다: 있는 만큼만 넘겨 본다.
    const [first, second] = sampleStore.banners;
    if (first?.headline)
      await expect(await canvas.findByText(first.headline)).toBeVisible();
    if (second) {
      await userEvent.click(canvas.getByRole("button", { name: "다음 배너" }));
      await expect(
        await canvas.findByText(`2 / ${sampleStore.banners.length}`),
      ).toBeVisible();
      if (second.headline)
        await expect(
          canvas.getByRole("link", { name: new RegExp(second.headline) }),
        ).toHaveAttribute("href", second.linkUrl);
    }
    await expect(
      await canvas.findByRole("link", {
        name: new RegExp(sampleStore.courses[0].title),
      }),
    ).toBeVisible();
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
