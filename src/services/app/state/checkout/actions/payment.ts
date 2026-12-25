import { action } from "@comwit/state";
import { checkout as api } from "@/services/app/api/checkout";
import { mutate } from "@/lib/commerce-state";
import { sampleOrders } from "@/lib/sample-shop";
import type { CheckoutInput, CheckoutView, ConfirmInput } from "@/lib/commerce";
import type { CheckoutActions, WidgetSession } from "../types";
import { checkout } from "../model";
export const paymentActions = action<CheckoutActions>(({ state }) => {
  class PaymentActions {
    private model = state(checkout);
    // 준비된 주문을 돌려준다. 실패하면 null이고 이전 주문도 비워서 pay()가 옛 주문을 결제하지 않는다.
    async prepare(input: CheckoutInput): Promise<CheckoutView | null> {
      let prepared: CheckoutView | null = null;
      await mutate(this.model, async () => {
        this.model.checkout = null;
        this.model.order = null;
        prepared = await api.prepare(input);
        this.model.checkout = prepared;
      });
      return prepared;
    }
    async pay(session: WidgetSession) {
      await mutate(this.model, async () => {
        const data = this.model.checkout;
        if (
          !data ||
          !session.approvalReady ||
          data.amount !== session.amount ||
          data.customerKey !== session.customerKey ||
          data.clientKey !== session.clientKey ||
          data.mode !== session.mode
        )
          throw new Error(
            "주문 정보가 변경됐습니다. 장바구니를 다시 확인해 주세요.",
          );
        await session.request(data);
      });
    }
    async confirm(input: ConfirmInput) {
      await mutate(this.model, async () => {
        this.model.order = await api.confirm(input);
      });
    }
    async placeSample(couponId?: string | null) {
      let id: string | null = null;
      await mutate(this.model, async () => {
        id = await sampleOrders.place(couponId);
      });
      return id;
    }
    clear() {
      this.model.checkout = null;
      this.model.order = null;
      this.model.error = null;
    }
  }
  return new PaymentActions();
});
