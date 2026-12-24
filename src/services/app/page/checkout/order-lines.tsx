"use client";
import { formatMoney, type CartView } from "@/lib/commerce";

/** 주문서의 상품과 배송비. 실제 주문서와 견본 주문서가 함께 쓴다. */
export function OrderLines({
  items,
  shippingFee,
}: Pick<CartView, "items" | "shippingFee">) {
  return (
    <>
      {items.map((line) => (
        <div
          key={line.skuId}
          className="flex items-center justify-between gap-3 border-t border-border pt-4"
        >
          <span>
            {line.name}
            <small className="block text-muted-foreground">
              {line.optionLabel} × {line.quantity}
            </small>
          </span>
          <b>{formatMoney(line.unitPrice * line.quantity)}</b>
        </div>
      ))}
      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        배송비<b>{formatMoney(shippingFee)}</b>
      </div>
    </>
  );
}
