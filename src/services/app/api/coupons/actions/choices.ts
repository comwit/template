"use server";
import { createAction } from "@/lib/utils";
import { quoteCoupon } from "@/lib/commerce";
import { requireCustomer } from "@/server/auth";
import { commerceAction, discountLabel } from "@/server/commerce";
import { cartRepository, couponRepository } from "@/server/repository";
import type { CouponChoice } from "../types";
async function _choices(): Promise<CouponChoice[]> {
  return commerceAction(async () => {
    const { id } = await requireCustomer();
    const [cart, claims] = await Promise.all([
      cartRepository.find(id),
      couponRepository.findClaims(id),
    ]);
    const lines = cart.items.map(({ item, sku }) => ({
      productId: sku.productId,
      unitPrice: sku.price,
      quantity: item.quantity,
    }));
    return claims
      .filter((row) => !couponRepository.claimProblem(row))
      .map(({ claim, coupon }) => {
        const { discount, reason } = quoteCoupon(
          couponRepository.couponTerms(coupon),
          lines,
          cart.shippingFee,
        );
        return {
          id: claim.id,
          name: coupon.name,
          discount,
          discountLabel: discountLabel(discount),
          reason,
        };
      })
      .sort((a, b) => b.discount - a.discount);
  });
}
export const choices = createAction(_choices);
