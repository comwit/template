import type { CheckoutAPI } from "@/services/app/api/checkout";
import { formatMoney, quoteCoupon } from "@/lib/commerce";
import { order as exampleOrder } from "../../fixtures";
import { mockApi } from "../runtime";
import { cartView } from "../commerce";
export const checkout = {
  widget: mockApi<CheckoutAPI["widget"]>((db) =>
    db.appUser
      ? {
          mode: "test",
          approvalReady: true,
          customerKey: db.appUser.id,
          clientKey: "storybook-only",
        }
      : null,
  ),
  prepare: mockApi<CheckoutAPI["prepare"]>((db, input) => {
    const cart = cartView(
      db,
      Object.fromEntries(
        input.items.map((item) => [item.skuId, item.quantity]),
      ),
    );
    const claim = db.content.claims.find(
      (item) => item.id === input.couponClaimId,
    );
    const coupon = db.content.coupons.find(
      (item) => item.id === claim?.couponId,
    );
    const quote = coupon
      ? quoteCoupon(coupon, cart.items, cart.shippingFee)
      : { discount: 0, lines: cart.items.map(() => 0) };
    const total = cart.total - quote.discount;
    const id = crypto.randomUUID();
    const orderId = "story-" + id;
    const order = structuredClone(exampleOrder);
    Object.assign(order, {
      id,
      number: orderId,
      displayNumber: orderId,
      address: input.address,
      total,
      totalLabel: formatMoney(total),
      subtotalLabel: formatMoney(cart.subtotal),
      discount: quote.discount,
      discountLabel: `-${formatMoney(quote.discount)}`,
      couponName: coupon?.name ?? null,
      shippingFee: cart.shippingFee,
      shippingLabel: formatMoney(cart.shippingFee),
      status: "pending",
      statusLabel: "결제 대기",
      paymentStatus: "pending",
      paymentLabel: "결제 대기",
      payment: null,
      history: [],
      items: cart.items.map((item, index) => ({
        id: crypto.randomUUID(),
        skuId: item.skuId,
        name: item.name,
        skuCode: "STORY-SKU",
        optionLabel: item.optionLabel,
        unitPrice: item.unitPrice,
        priceLabel: item.priceLabel,
        quantity: item.quantity,
        refundedQuantity: 0,
        refundableQuantity: item.quantity,
        discount: quote.lines[index],
        refundedAmount: 0,
        image: null,
      })),
    });
    db.orders.unshift(order);
    return {
      id,
      orderId,
      orderName: cart.items[0]?.name ?? "예시 주문",
      amount: total,
      clientKey: "storybook-only",
      customerKey: db.appUser?.id ?? "story-guest",
      customerEmail: db.appUser?.email ?? "guest@example.test",
      successUrl: "https://example.test/storybook/success",
      failUrl: "https://example.test/storybook/fail",
      mode: "test",
    };
  }),
  confirm: mockApi<CheckoutAPI["confirm"]>((db, input) => {
    const order = db.orders.find((item) => item.number === input.orderId);
    if (!order || order.total !== input.amount)
      throw new Error("예시 주문을 확인해주세요.");
    Object.assign(order, {
      status: "confirmed",
      statusLabel: "주문 확인",
      paymentStatus: "paid",
      paymentLabel: "결제 완료",
    });
    return order;
  }),
} satisfies CheckoutAPI;
