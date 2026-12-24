/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import BannersPage from "@/services/admin/page/banners";
import { adminRoutes } from "@/lib/admin-routes";
import { sampleStore } from "../fixtures";
import { adminPageDecorators, adminPageParameters } from "./preview";
import { bannerRows } from "./fixtures";

const meta = {
  id: "admin-banners",
  title: "어드민/배너",
  component: BannersPage,
  decorators: adminPageDecorators,
  parameters: { ...adminPageParameters(adminRoutes.banners) },
  tags: ["!autodocs"],
} satisfies Meta<typeof BannersPage>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "목록",
  parameters: { apiMock: { data: { banners: bannerRows } } },
};
export const Sample: Story = {
  name: "견본 플랫폼의 배너",
  parameters: { apiMock: { data: sampleStore } },
};
export const Empty: Story = {
  name: "빈 화면",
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
