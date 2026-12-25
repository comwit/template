import { couponCode, formatMoney, quoteCoupon } from "@/lib/commerce";
import { couponLabels } from "@/lib/content";
import type { CouponsAPI } from "@/services/app/api/coupons";
import { cartView } from "../commerce";
import { couponView, openCoupons } from "../content";
import { findItem, mockApi } from "../runtime";
export const coupons = {
  offers: mockApi<CouponsAPI["offers"]>((db) =>
    openCoupons(db).map((coupon) => couponView(db, coupon)),
  ),
  mine: mockApi<CouponsAPI["mine"]>((db) =>
    db.content.claims.map(({ id, couponId, used }) => ({
      id,
      ...couponLabels(findItem(db.content.coupons, couponId)),
      usable: !used,
      stateLabel: used ? "사용 완료" : "사용 가능",
    })),
  ),
  claim: mockApi<CouponsAPI["claim"]>((db, request) => {
    const coupon = openCoupons(db).find((item) =>
      "code" in request
        ? item.code === couponCode.safeParse(request.code).data
        : item.id === request.couponId,
    );
    if (!coupon) throw new Error("쓸 수 없는 쿠폰입니다.");
    if (db.content.claims.some((item) => item.couponId === coupon.id))
      throw new Error("이미 받은 쿠폰입니다.");
    db.content.claims.unshift({
      id: "claim-" + coupon.id,
      couponId: coupon.id,
      used: false,
    });
  }),
  choices: mockApi<CouponsAPI["choices"]>((db) => {
    const cart = cartView(db);
    return db.content.claims
      .filter((claim) => !claim.used)
      .map(({ id, couponId }) => {
        const coupon = findItem(db.content.coupons, couponId);
        const { discount, reason } = quoteCoupon(
          coupon,
          cart.items,
          cart.shippingFee,
        );
        return {
          id,
          name: coupon.name,
          discount,
          discountLabel: `-${formatMoney(discount)}`,
          reason,
        };
      });
  }),
} satisfies CouponsAPI;
