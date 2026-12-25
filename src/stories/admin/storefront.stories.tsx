/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import StorefrontPage from "@/services/admin/page/storefront";
import { adminRoutes } from "@/lib/admin-routes";
import { adminPageDecorators, adminPageParameters } from "./preview";
import { sampleStore } from "../fixtures";

const meta = {
  id: "admin-storefront",
  title: "어드민/홈 화면",
  component: StorefrontPage,
  decorators: adminPageDecorators,
  parameters: {
    ...adminPageParameters(adminRoutes.storefront),
    apiMock: { data: sampleStore },
  },
  tags: ["!autodocs"],
} satisfies Meta<typeof StorefrontPage>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "기본" };
/** 순서를 바꾸고 하나를 끈 뒤 저장한다. */
export const Arranging: Story = {
  name: "순서 바꾸기",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "이벤트 위로" }),
    );
    await userEvent.click(canvas.getByRole("switch", { name: "매거진 켜기" }));
    await userEvent.click(canvas.getByRole("button", { name: "홈 저장" }));
    await waitFor(() =>
      expect(
        canvas.getByRole("switch", { name: "매거진 켜기" }),
      ).not.toBeChecked(),
    );
  },
};
export const Empty: Story = {
  name: "비어 있음",
  parameters: { apiMock: { mode: "empty" } },
};
export const Loading: Story = {
  name: "로딩",
  parameters: { apiMock: { mode: "loading" } },
};
export const Error: Story = {
  name: "오류",
  parameters: { apiMock: { mode: "error" } },
};
