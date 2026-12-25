import type { Query } from "@comwit/state";
import type { CouponChoice, CouponClaimView, CouponView } from "@/lib/commerce";
import type { ClaimRequest } from "@/services/app/api/coupons";
export type { CouponChoice, CouponClaimView, CouponView } from "@/lib/commerce";
export type CouponsState = {
  offers: Query<CouponView[]>;
  mine: Query<CouponClaimView[]>;
  /** 장바구니가 바뀌면 다시 묻게, 담은 상품과 수량을 열쇠로 쓴다. */
  choices: Query<CouponChoice[], string>;
  isSaving: boolean;
  error: string | null;
};
export type CouponsActions = {
  /** 받았으면 true. 로그인이 필요하면 로그인 화면으로 보낸다. */
  claim(request: ClaimRequest): Promise<boolean>;
  /** 주문을 끝낸 뒤 남은 쿠폰을 다시 부른다. */
  refresh(): Promise<void>;
};
