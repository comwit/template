import type { CouponChoice, CouponClaimView, CouponView } from "@/lib/commerce";
export type { CouponChoice, CouponClaimView, CouponView } from "@/lib/commerce";
export type ClaimRequest = { couponId: string } | { code: string };
export interface CouponsAPI {
  /** 지금 받을 수 있는 기간의 쿠폰. 로그인하지 않아도 본다. */
  offers(): Promise<CouponView[]>;
  /** 받은 쿠폰. */
  mine(): Promise<CouponClaimView[]>;
  claim(request: ClaimRequest): Promise<void>;
  /** 지금 장바구니에 받은 쿠폰을 하나씩 써 본 결과. 할인이 큰 것부터. */
  choices(): Promise<CouponChoice[]>;
}
