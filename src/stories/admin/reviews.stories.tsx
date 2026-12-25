/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import ReviewsPage from "@/services/admin/page/reviews";
import { adminRoutes } from "@/lib/admin-routes";
import { adminPageDecorators, adminPageParameters } from "./preview";
import { sampleStore, reviewExamples } from "../fixtures";

const meta = {
  id: "admin-reviews",
  title: "어드민/리뷰",
  component: ReviewsPage,
  decorators: adminPageDecorators,
  parameters: {
    ...adminPageParameters(adminRoutes.reviews),
    apiMock: {
      data: {
        ...sampleStore,
        content: { ...sampleStore.content, reviews: reviewExamples },
      },
    },
  },
  tags: ["!autodocs"],
} satisfies Meta<typeof ReviewsPage>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "기본" };
/** 답글을 달고, 숨긴다. */
export const Managing: Story = {
  name: "답글과 숨기기",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [, reply] = await canvas.findAllByRole("button", {
      name: "답글 쓰기",
    });
    await userEvent.click(reply);
    const dialog = within(
      await within(canvasElement.ownerDocument.body).findByRole("dialog"),
    );
    await userEvent.type(dialog.getByLabelText("답글"), "고맙습니다");
    await userEvent.click(dialog.getByRole("button", { name: "저장" }));
    await waitFor(() =>
      expect(canvas.getByText("답글: 고맙습니다")).toBeVisible(),
    );
    await userEvent.click(canvas.getAllByRole("button", { name: "숨기기" })[0]);
    await waitFor(() => expect(canvas.getByText("숨김")).toBeVisible());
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
