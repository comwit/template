"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatMoney } from "@/lib/commerce";
import { useCart } from "@/services/app/state/cart";
import { useCheckout } from "@/services/app/state/checkout";
import { useUser } from "@/services/app/state/user";
import { Button } from "@/lib/components/ui/button";
import { CouponPicker, useChosenCoupon } from "./coupon-picker";
import { OrderLines } from "./order-lines";

/** 견본 상점의 주문서. 배송지와 결제를 묻지 않고 이 브라우저에만 주문을 남긴다. */
export function SampleCheckout() {
  const router = useRouter();
  const shopper = useUser((s) => s.me.data);
  const { cart, cartActions } = useCart((s) => ({
    cart: shopper ? s.cart.load(shopper.id) : s.cart,
    cartActions: s.actions,
  }));
  const { actions, pending } = useCheckout((s) => ({
    actions: s.actions,
    pending: s.isSaving,
  }));
  const [couponId, setCouponId] = useState<string | null>(null);
  const coupon = useChosenCoupon(cart.data?.items ?? [], couponId);
  const discount = coupon?.discount ?? 0;
  if (!cart.data) return null;
  if (!cart.data.items.length)
    return (
      <div className="mx-auto max-w-xl space-y-5 px-5 py-12">
        <Link href="/cart">장바구니로 돌아가기</Link>
      </div>
    );
  return (
    <section className="mx-auto max-w-xl space-y-5 px-5 py-12">
      <h1 className="text-display-sm">주문서</h1>
      <OrderLines
        items={cart.data.items}
        shippingFee={cart.data.shippingFee}
        discount={discount}
      >
        <CouponPicker
          items={cart.data.items}
          selected={coupon?.id ?? null}
          onChange={(next) => setCouponId(next?.id ?? null)}
        />
      </OrderLines>
      <p className="rounded-card bg-muted p-4 text-body-sm">
        견본 상점이라 실제로 결제되거나 배송되지 않아요. 주문은 이 브라우저에만
        남아요.
      </p>
      <Button
        className="w-full"
        size="lg"
        disabled={pending || cart.data.items.some((line) => !line.purchasable)}
        onClick={async () => {
          const id = await actions.placeSample(coupon?.id);
          if (!id) return;
          router.replace("/account/orders/" + id);
          await cartActions.refresh();
        }}
      >
        {formatMoney(cart.data.total - discount)} 견본 주문하기
      </Button>
    </section>
  );
}
