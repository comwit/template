"use client";
import { Button } from "@/lib/components/ui/button";
import type { CouponView } from "@/lib/commerce";
import { useCoupons } from "@/services/app/state/coupons";

/** 쿠폰 한 장과 받기 단추. */
export function CouponTicket({ coupon }: { coupon: CouponView }) {
  const { busy, actions } = useCoupons((s) => ({
    busy: s.isSaving,
    actions: s.actions,
  }));
  return (
    <div className="shop-ticket">
      <CouponText coupon={coupon} />
      <Button
        disabled={busy || !coupon.claimable}
        onClick={() => void actions.claim({ couponId: coupon.id })}
      >
        {coupon.stateLabel}
      </Button>
    </div>
  );
}

export function CouponText({
  coupon,
}: {
  coupon: Pick<
    CouponView,
    "name" | "benefitLabel" | "conditionLabel" | "periodLabel"
  >;
}) {
  return (
    <div>
      <strong>{coupon.benefitLabel}</strong>
      <b>{coupon.name}</b>
      <small>
        {coupon.conditionLabel}
        <br />
        {coupon.periodLabel}
      </small>
    </div>
  );
}
