/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import OrderDetail from "@/services/app/page/order-detail";
import { reviews } from "../mocks/app-api/reviews";
import { order } from "../fixtures";

const delivered = {
  ...order,
  fulfillmentStatus: "delivered",
  fulfillmentLabel: "배송 완료",
  total: 53000,
  totalLabel: "53,000원",
  discount: 5000,
  discountLabel: "-5,000원",
  couponName: "예시 쿠폰",
};
const meta = {
  id: "shop-order-detail",
  title: "쇼핑몰/주문 상세",
  component: OrderDetail,
  args: { orderId: order.id },
  parameters: {
    nextjs: {
      appDirectory: true,
      navigation: { pathname: "/account/orders/" + order.id },
    },
    apiMock: { data: { orders: [delivered] } },
  },
  tags: ["!autodocs"],
} satisfies Meta<typeof OrderDetail>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "쿠폰을 쓴 주문" };
export const WriteReview: Story = {
  name: "리뷰 쓰기",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole("button", { name: "리뷰 쓰기" }),
    );
    const dialog = within(
      await within(canvasElement.ownerDocument.body).findByRole("dialog"),
    );
    await userEvent.click(dialog.getByRole("button", { name: "4점" }));
    await userEvent.type(dialog.getByLabelText(/^리뷰/), "잘 쓰고 있어요");
    await userEvent.click(dialog.getByRole("button", { name: "리뷰 남기기" }));
    await waitFor(() =>
      expect(reviews.write).toHaveBeenCalledWith({
        orderItemId: order.items[0].id,
        rating: 4,
        content: "잘 쓰고 있어요",
        images: [],
        attributes: [],
      }),
    );
  },
};
