import type { CouponsAPI } from "@/services/app/api/coupons";
import { sampleCouponChoices, sampleCouponOffers } from "./content";
import { sampleCart } from "./visitor";

export {
  sampleArticles,
  sampleCatalog,
  sampleData,
  sampleEvents,
  sampleStorefront,
} from "./catalog";
export { sampleNotices, sampleReviews } from "./content";
export { sampleCart, sampleOrders, sampleUser } from "./visitor";

/** 받은 쿠폰은 이 브라우저에 남고, 주문서에서는 견본 장바구니로 할인을 계산한다. */
export const sampleCoupons: CouponsAPI = {
  ...sampleCouponOffers,
  async choices() {
    const cart = await sampleCart.find();
    return sampleCouponChoices(cart.items, cart.shippingFee);
  },
};
