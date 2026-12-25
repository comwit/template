/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import Coupons from "@/services/app/page/coupons";
import { sampleStore } from "../fixtures";

const meta = {
  id: "shop-coupons",
  title: "쇼핑몰/쿠폰",
  parameters: {
    nextjs: { appDirectory: true, navigation: { pathname: "/coupons" } },
    apiMock: { data: sampleStore },
  },
  render: () => <Coupons />,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "받기 전" };
/** 코드로 한 장을 받으면 내 쿠폰으로 옮겨 간다. */
export const ClaimByCode: Story = {
  name: "코드로 받기",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(await canvas.findByLabelText("쿠폰 코드"), "hello3000");
    await userEvent.click(canvas.getByRole("button", { name: "받기" }));
    await waitFor(() => expect(canvas.getByText("사용 가능")).toBeVisible());
  },
};
export const Empty: Story = {
  name: "쿠폰 없음",
  parameters: { apiMock: { mode: "empty" } },
};
