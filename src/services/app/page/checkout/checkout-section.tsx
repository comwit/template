"use client";
import Link from "next/link";
import { PaymentWidget } from "@/lib/payment-widget";
import { useRef, useState } from "react";
import { useCart } from "@/services/app/state/cart";
import { useUser } from "@/services/app/state/user";
import { useCheckout, type WidgetSession } from "@/services/app/state/checkout";
import { AddressSearch } from "@/lib/components/address-search";
import { Button } from "@/lib/components/ui/button";
import { TextField } from "@/lib/components/ui/text-field";
import { Input } from "@/lib/components/ui/input";
import { formatMoney, addressSchema } from "@/lib/commerce";
import { toast } from "@/lib/components/ui/toast";
import { newRequestKey } from "@/lib/commerce-state";
import { CouponPicker, useChosenCoupon } from "./coupon-picker";
import { OrderLines } from "./order-lines";

export function CheckoutSection() {
  const [session, setSession] = useState<WidgetSession | null>(null);
  const member = useUser((s) => s.me.data);
  const { cart, busy } = useCart((s) => ({
    cart: member ? s.cart.load(member.id) : s.cart,
    busy: s.isSaving || s.cart.isLoading,
  }));
  const {
    items = [],
    subtotal = 0,
    shippingFee: shipping = 0,
  } = cart.data ?? {};
  const [couponId, setCouponId] = useState<string | null>(null);
  const coupon = useChosenCoupon(items, member ? couponId : null);
  const discount = coupon?.discount ?? 0;
  const total = subtotal + shipping - discount;
  const { actions, pending, error, widget } = useCheckout((s) => ({
    actions: s.actions,
    widget: member ? s.widget.load(member.id) : s.widget,
    pending: s.isSaving,
    error: s.error,
  }));
  const request = useRef({ payload: "", key: "" });
  const [place, setPlace] = useState({ postalCode: "", address: "" });
  const detailInput = useRef<HTMLInputElement>(null);
  if (!member)
    return (
      <div className="mx-auto max-w-lg py-16">
        <Link href="/login">로그인 후 주문하기</Link>
      </div>
    );
  if (cart.isError) return <p role="alert">{cart.error}</p>;
  if (busy && !items.length)
    return (
      <p className="py-16 text-center text-muted-foreground">
        장바구니를 불러오는 중입니다.
      </p>
    );
  if (!items.length)
    return (
      <div className="mx-auto max-w-xl space-y-5 px-5 py-12">
        <Link href="/cart">장바구니로 돌아가기</Link>
      </div>
    );
  return (
    <section className="mx-auto max-w-xl space-y-5 px-5 py-12">
      <h1 className="text-display-sm">주문서</h1>
      <OrderLines items={items} shippingFee={shipping} discount={discount}>
        <CouponPicker
          items={items}
          selected={coupon?.id ?? null}
          onChange={(next) => setCouponId(next?.id ?? null)}
        />
      </OrderLines>
      {widget.isLoading ? (
        <p>결제 설정을 확인하고 있습니다.</p>
      ) : !widget.data ? (
        <p role="status">
          {widget.error ||
            "결제 준비 중입니다. 현재는 주문과 결제가 불가능합니다."}
        </p>
      ) : (
        <>
          <h2 className="text-title-md">배송지</h2>
          <form
            className="space-y-4"
            onChange={() => {
              request.current = { payload: "", key: "" };
            }}
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                !widget.data?.approvalReady ||
                !session ||
                session.amount !== total ||
                pending ||
                busy
              )
                return;
              const result = addressSchema.safeParse(
                Object.fromEntries(new FormData(e.currentTarget)),
              );
              if (!result.success) {
                toast.error(
                  "연락처와 우편번호 5자리, 배송지 정보를 확인해 주세요.",
                );
                return;
              }
              const payload = JSON.stringify({
                items,
                address: result.data,
                couponClaimId: coupon?.id,
                total,
              });
              if (request.current.payload !== payload)
                request.current = { payload, key: newRequestKey() };
              const prepared = await actions.prepare({
                items: items.map(({ skuId, quantity }) => ({
                  skuId,
                  quantity,
                })),
                expectedTotal: total,
                address: result.data,
                couponClaimId: coupon?.id,
                requestKey: request.current.key,
              });
              if (prepared) await actions.pay(session);
            }}
          >
            <TextField label="받는 분">
              <Input name="name" autoComplete="name" required />
            </TextField>
            <TextField label="연락처">
              <Input name="phone" inputMode="tel" autoComplete="tel" required />
            </TextField>
            <div className="flex items-end gap-2">
              <TextField label="우편번호" className="flex-1">
                <Input
                  name="postalCode"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={5}
                  value={place.postalCode}
                  onChange={(e) =>
                    setPlace({ ...place, postalCode: e.target.value })
                  }
                  required
                />
              </TextField>
              <AddressSearch
                onSelect={(value) => {
                  setPlace(value);
                  // 창이 닫히며 초점을 되돌린 다음에 상세 주소로 옮긴다.
                  window.setTimeout(() => detailInput.current?.focus(), 300);
                }}
              />
            </div>
            <TextField label="주소">
              <Input
                name="address"
                autoComplete="street-address"
                value={place.address}
                onChange={(e) =>
                  setPlace({ ...place, address: e.target.value })
                }
                required
              />
            </TextField>
            <TextField label="상세 주소">
              <Input
                ref={detailInput}
                name="detail"
                placeholder="동·호수, 층"
              />
            </TextField>
            <TextField label="배송 메모">
              <Input name="memo" />
            </TextField>
            <PaymentWidget
              settings={widget.data}
              amount={total}
              onReady={setSession}
            />
            {error && <p role="alert">{error}</p>}
            <Button
              className="w-full"
              size="lg"
              type="submit"
              disabled={
                !widget.data.approvalReady ||
                !session ||
                session.amount !== total ||
                busy ||
                pending ||
                items.some((i) => !i.purchasable)
              }
            >
              {formatMoney(total)}{" "}
              {widget.data.mode === "test" ? "테스트 결제" : "결제하기"}
            </Button>
          </form>
        </>
      )}
    </section>
  );
}
