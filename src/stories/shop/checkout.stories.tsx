/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { PostcodeResult } from "@/lib/postcode";
import Checkout from "@/services/app/page/checkout";
import { sampleStore, product } from "../fixtures";

const meta = {
  id: "shop-checkout",
  title: "쇼핑몰/주문서",
  component: Checkout,
  parameters: {
    nextjs: { appDirectory: true, navigation: { pathname: "/checkout" } },
  },
  tags: ["!autodocs"],
} satisfies Meta<typeof Checkout>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "주문서" };
/** 받은 쿠폰을 고르면 할인과 결제 금액이 함께 바뀐다. */
export const WithCoupon: Story = {
  name: "쿠폰 고르기",
  parameters: {
    apiMock: {
      data: {
        content: {
          ...sampleStore.content,
          claims: [{ id: "claim-1", couponId: "HELLO3000", used: false }],
        },
        cart: { [product.skus[0].id]: 2 },
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(canvas.getByText("쓸 수 있는 쿠폰 1장")).toBeVisible(),
    );
    await userEvent.click(canvas.getByRole("combobox", { name: "쿠폰" }));
    await userEvent.click(
      await within(canvasElement.ownerDocument.body).findByRole("option", {
        name: /반가워요 쿠폰/,
      }),
    );
    await waitFor(() => expect(canvas.getByText("-3,000원")).toBeVisible());
  },
};
/** 다음 서버를 부르지 않고 검색 결과를 고른 뒤의 화면을 확인한다. */
export const AddressPicked: Story = {
  name: "주소 검색으로 채우기",
  beforeEach: () => {
    const target = window as unknown as { kakao?: unknown };
    const original = target.kakao;
    target.kakao = {
      Postcode: class {
        constructor(
          private options: { oncomplete(result: PostcodeResult): void },
        ) {}
        embed(element: HTMLElement) {
          const button = document.createElement("button");
          button.textContent = "예시 검색 결과";
          button.onclick = () =>
            this.options.oncomplete({
              zonecode: "00000",
              userSelectedType: "R",
              roadAddress: "예시시 예시구 예시로 1",
              jibunAddress: "예시시 예시구 예시동 1-1",
              bname: "예시동",
              buildingName: "예시아파트",
              apartment: "Y",
            });
          element.append(button);
        }
      },
    };
    return () => {
      target.kakao = original;
    };
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "주소 검색" }),
    );
    await userEvent.click(
      await within(canvasElement.ownerDocument.body).findByText(
        "예시 검색 결과",
      ),
    );
    await waitFor(() =>
      expect(canvas.getByLabelText("우편번호")).toHaveValue("00000"),
    );
    await expect(canvas.getByLabelText("주소")).toHaveValue(
      "예시시 예시구 예시로 1 (예시동, 예시아파트)",
    );
    await waitFor(() =>
      expect(canvas.getByLabelText("상세 주소")).toHaveFocus(),
    );
  },
};
