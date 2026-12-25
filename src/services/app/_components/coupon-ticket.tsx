"use client";
import { Button } from "@/lib/components/ui/button";
import type { CouponView } from "@/lib/commerce";
import { sampleShop } from "@/lib/shop-mode";
import { useCoupons } from "@/services/app/state/coupons";

/** 쿠폰 한 장과 받기 단추. */
export function CouponTicket({ coupon: served }: { coupon: CouponView }) {
  const { busy, actions, offers } = useCoupons((s) => ({
    busy: s.isSaving,
    actions: s.actions,
    // 견본에서 받은 쿠폰은 이 브라우저에만 있어 서버가 그린 화면은 모른다. 브라우저에서 한 번 더 읽어 맞춘다.
    offers: sampleShop ? s.offers.load() : s.offers,
  }));
  const coupon = offers.data.find((offer) => offer.id === served.id) ?? served;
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
