/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import ArticlesPage from "@/services/admin/page/articles";
import { adminRoutes } from "@/lib/admin-routes";
import { adminPageDecorators, adminPageParameters } from "./preview";
import { sampleStore } from "../fixtures";

const meta = {
  id: "admin-articles",
  title: "어드민/매거진",
  component: ArticlesPage,
  decorators: adminPageDecorators,
  parameters: {
    ...adminPageParameters(adminRoutes.articles),
    apiMock: { data: sampleStore },
  },
  tags: ["!autodocs"],
} satisfies Meta<typeof ArticlesPage>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "기본" };
/** 고치는 창을 열어 본다. */
export const Editing: Story = {
  name: "고치는 창",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole("button", {
        name: "예시로 넣은 매거진 글",
      }),
    );
    const body = within(canvasElement.ownerDocument.body);
    const dialog = within(await body.findByRole("dialog", { name: "글 수정" }));
    await waitFor(() =>
      expect(dialog.getByRole("textbox", { name: /^제목/ })).toHaveValue(
        "예시로 넣은 매거진 글",
      ),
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
