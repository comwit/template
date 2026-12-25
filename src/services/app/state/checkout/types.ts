import type {
  CheckoutInput,
  CheckoutView,
  ConfirmInput,
  OrderView,
} from "@/lib/commerce";
export type * from "@/lib/commerce";
import type { Query } from "@comwit/state";
import type { WidgetSettings } from "@/services/app/api/checkout";
export type { WidgetSettings };
import type { WidgetSession } from "@/lib/payment-widget";
export type { WidgetSession };
export type CheckoutState = {
  widget: Query<WidgetSettings | null, string>;
  checkout: CheckoutView | null;
  order: OrderView | null;
  isSaving: boolean;
  error: string | null;
};
export type CheckoutActions = {
  /** 준비된 주문. 실패(오류는 state.error)했거나 다른 저장이 진행 중이면 null. null이 아니면 이어서 pay(session)를 부른다. */
  prepare(input: CheckoutInput): Promise<CheckoutView | null>;
  pay(session: WidgetSession): Promise<void>;
  confirm(input: ConfirmInput): Promise<void>;
  /** 견본 상점에서 결제 없이 주문을 남긴다. `couponId` 는 주문서에서 고른 쿠폰. 주문 id, 실패하면 null. */
  placeSample(couponId?: string | null): Promise<string | null>;
  clear(): void;
};
