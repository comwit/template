"use client";

import { useState } from "react";
import Link from "next/link";
import { useOrders } from "@/services/app/state/orders";
import { siteText, courseText } from "@/lib/ui-text";
import { Button } from "@/lib/components/ui/button";
import { Textarea } from "@/lib/components/ui/textarea";
import { TextField } from "@/lib/components/ui/text-field";
import {
  RefundEstimate,
  RefundPolicy,
} from "@/services/app/_components/refund-estimate";

export { OrderDetailSkeleton } from "./skeleton";

// 빈 깡통. 파생 프로젝트에서 섹션 파일로 나눠 채운다(page.ai.md).
// 읽는 상태: useOrders detail(.suspend(orderId)), isSaving. 첫 응답 전에는 라우트의 OrderDetailSkeleton,
// 캐시 없이 받은 거부(비로그인 등)는 account/error.tsx 가 그린다. 액션: cancel(미결제 취소), requestRefund(환불 신청).
// 환불은 돌려받을 금액과 계산한 방법(order.refundQuote)을 먼저 보여 주고 신청을 받는다. 기간이나 진도로 막지 않는다.
export default function OrderDetail({ orderId }: { orderId: string }) {
  const [reason, setReason] = useState("");
  const orders = useOrders((state) => ({
    detail: state.detail.suspend(orderId),
    isSaving: state.isSaving,
    error: state.error,
    actions: state.actions,
  }));
  const detail = orders.detail;
  const order = detail.data;

  if (detail.isError)
    return (
      <main className="course-page">
        <h1 className="text-display-sm text-balance">
          {siteText.pages["order-detail"]}
        </h1>
        <p className="mt-8 text-body text-destructive">
          {detail.error}{" "}
          <Link href="/login" className="underline">
            {siteText.pages["login"]}
          </Link>
        </p>
      </main>
    );
  if (!order)
    return (
      <main className="course-page">
        <h1 className="text-display-sm text-balance">
          {siteText.pages["order-detail"]}
        </h1>
        <p className="mt-8 text-body text-muted-foreground">
          {courseText.empty}
        </p>
      </main>
    );

  return (
    <main className="course-page">
      <p className="text-body-sm text-muted-foreground">
        {siteText.pages["order-detail"]} · {order.displayNumber} ·{" "}
        {order.itemTypeLabel}
      </p>
      <h1 className="mt-2 text-display-sm text-balance">{order.itemTitle}</h1>
      <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-body">
        <dt className="text-muted-foreground">상태</dt>
        <dd>
          {order.statusLabel} · {order.paymentLabel}
        </dd>
        <dt className="text-muted-foreground">주문일</dt>
        <dd>{order.createdLabel}</dd>
        <dt className="text-muted-foreground">정가</dt>
        <dd>{order.listPriceLabel}</dd>
        <dt className="text-muted-foreground">할인</dt>
        <dd>{order.discountLabel}</dd>
        <dt className="text-muted-foreground">쿠폰</dt>
        <dd>
          {order.couponDiscountLabel}
          {order.couponCode ? ` (${order.couponCode})` : ""}
        </dd>
        <dt className="text-muted-foreground">결제 금액</dt>
        <dd>{order.totalLabel}</dd>
      </dl>

      {order.payment ? (
        <section className="mt-8">
          <h2 className="text-title-lg">결제</h2>
          <p className="mt-2 text-body">
            {order.payment.statusLabel} · {order.payment.amountLabel} ·{" "}
            {order.payment.method} · {order.payment.createdLabel}
            {order.payment.refundedAmount > 0
              ? ` · 환불 ${order.payment.refundedLabel}`
              : ""}
          </p>
          {order.payment.receiptUrl ? (
            <Link
              href={order.payment.receiptUrl}
              target="_blank"
              rel="noreferrer"
              className="text-body-sm underline"
            >
              영수증
            </Link>
          ) : null}
        </section>
      ) : null}

      {order.refunds.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-title-lg">환불</h2>
          <ul className="mt-2 flex flex-col gap-1 text-body">
            {order.refunds.map((refund) => (
              <li key={refund.id}>
                {refund.statusLabel} · {refund.amountLabel} · {refund.reason} ·{" "}
                {refund.createdLabel}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {order.refundRequest ? (
        <section className="mt-8">
          <h2 className="text-title-lg">{courseText.refunds}</h2>
          <p className="mt-2 text-body">
            {order.refundRequest.statusLabel}
            {order.refundRequest.status === "approved"
              ? ` · ${order.refundRequest.refundedLabel} 환불`
              : ""}{" "}
            · {order.refundRequest.createdLabel}
          </p>
          <p className="text-body-sm text-soft-foreground">
            {order.refundRequest.reason}
          </p>
          {order.refundRequest.quote ? (
            <div className="mt-4 max-w-xl">
              <RefundEstimate quote={order.refundRequest.quote} />
              <p className="mt-3 text-body-sm break-keep text-soft-foreground">
                운영자가 확인하면 바로 환불해요. 그 전에 레슨을 더 들으면 금액이
                줄어요.
              </p>
            </div>
          ) : null}
          {order.refundRequest.note &&
          order.refundRequest.status !== "pending" ? (
            <p className="text-body-sm text-muted-foreground">
              답변: {order.refundRequest.note}
            </p>
          ) : null}
        </section>
      ) : null}

      <section className="mt-8 flex flex-col gap-3">
        {order.status === "confirmed" &&
        order.enrollmentId &&
        order.courseId ? (
          <Button asChild variant="outline" className="w-fit">
            <Link href={`/learn/${order.courseId}`}>
              {siteText.pages["learn"]}
            </Link>
          </Button>
        ) : null}
        {order.status === "confirmed" && order.purchaseId ? (
          <Button asChild variant="outline" className="w-fit">
            <Link href="/account/products">
              {siteText.pages["my-products"]}
            </Link>
          </Button>
        ) : null}
        {order.status === "pending" ? (
          <div className="flex gap-2">
            <Button asChild className="w-fit">
              <Link href={`/checkout/${order.itemType}/${order.itemId}`}>
                결제 계속하기
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={orders.isSaving}
              onClick={() => orders.actions.cancel(order.id)}
            >
              미결제 취소
            </Button>
          </div>
        ) : null}
      </section>

      {order.canRequestRefund && order.refundQuote ? (
        <section className="mt-8 max-w-xl">
          <h2 className="text-title-lg">{courseText.refunds}</h2>
          <div className="mt-3">
            <RefundEstimate quote={order.refundQuote} />
          </div>
          <p className="mt-3 text-body-sm break-keep text-soft-foreground">
            신청한 뒤에 레슨을 더 들으면 금액이 줄어요. 환불이 끝나면 이{" "}
            {order.itemType === "course" ? "강의는" : "상품은"} 더 볼 수 없어요.
          </p>
          <RefundPolicy lines={order.refundQuote.policy} />
          <div className="mt-4 flex flex-col gap-3">
            <TextField label="환불 사유" required>
              <Textarea
                value={reason}
                maxLength={500}
                onChange={(event) => setReason(event.target.value)}
                placeholder="환불을 신청하는 이유를 적어주세요."
              />
            </TextField>
            {orders.error ? (
              <p role="alert" className="text-body-sm text-destructive">
                {orders.error}
              </p>
            ) : null}
            <Button
              type="button"
              className="w-fit"
              disabled={orders.isSaving || reason.trim().length < 2}
              onClick={async () => {
                await orders.actions.requestRefund(order.id, reason.trim());
                setReason("");
              }}
            >
              {courseText.refunds}
            </Button>
          </div>
        </section>
      ) : null}

      {order.history.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-title-lg">이력</h2>
          <ul className="mt-2 flex flex-col gap-1 text-body-sm text-muted-foreground">
            {order.history.map((entry) => (
              <li key={entry.id}>
                {entry.createdLabel} · {entry.action}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="course-desktop-only mt-8 text-body-sm">
        <Link href="/account/orders" className="underline">
          {siteText.pages["orders"]}
        </Link>
      </p>
    </main>
  );
}
