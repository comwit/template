/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import NoticesPage from "@/services/admin/page/notices";
import { adminRoutes } from "@/lib/admin-routes";
import { adminPageDecorators, adminPageParameters } from "./preview";
import { sampleStore } from "../fixtures";

const meta = {
  id: "admin-notices",
  title: "어드민/공지와 자주 묻는 것",
  component: NoticesPage,
  decorators: adminPageDecorators,
  parameters: {
    ...adminPageParameters(adminRoutes.notices),
    apiMock: { data: sampleStore },
  },
  tags: ["!autodocs"],
} satisfies Meta<typeof NoticesPage>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "기본" };
export const Faqs: Story = {
  name: "자주 묻는 것",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "자주 묻는 것" }),
    );
    await waitFor(() =>
      expect(canvas.getByText("배송은 얼마나 걸리나요?")).toBeVisible(),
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
