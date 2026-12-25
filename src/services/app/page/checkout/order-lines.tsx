"use client";
import type { ReactNode } from "react";
import { formatMoney, type CartView } from "@/lib/commerce";

/** 주문서의 상품, 쿠폰 할인, 배송비. 실제 주문서와 견본 주문서가 함께 쓴다. */
export function OrderLines({
  items,
  shippingFee,
  discount = 0,
  children,
}: Pick<CartView, "items" | "shippingFee"> & {
  /** 주문서에서 고른 쿠폰의 할인. */
  discount?: number;
  /** 상품과 금액 사이에 놓는 것. 쿠폰 고르기가 들어온다. */
  children?: ReactNode;
}) {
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
      {children}
      {discount > 0 && (
        <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
          쿠폰 할인<b>-{formatMoney(discount)}</b>
        </div>
      )}
      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        배송비<b>{formatMoney(shippingFee)}</b>
      </div>
    </>
  );
}
