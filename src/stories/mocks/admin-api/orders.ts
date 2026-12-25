import type { AdminOrdersAPI } from "@/services/admin/api/orders";
import { checkRefundAmount, formatWon } from "@/lib/course";
import { findItem, list, mockApi } from "../runtime";
import { nowLabel, statusLabel } from "../labels";
import type { MockData } from "../data";

/** 환불을 주문·결제·수강에 반영한다. 환불 신청 승인과 관리자 환불이 같이 쓴다. 금액 규칙은 서버와 같다. */
export function applyRefund(
  db: MockData,
  orderId: string,
  reason: string,
  requested: number | null,
  note = reason,
) {
  const order = findItem(db.orders, orderId);
  const payment = db.payments.find((item) => item.orderId === order.id);
  if (!payment?.refundableAmount || payment.status !== "done")
    throw new Error("환불 가능한 결제가 없습니다.");
  const limits = {
    amount: order.refundQuote?.amount ?? 0,
    max: payment.refundableAmount,
  };
  const amount = requested ?? limits.amount;
  const problem = checkRefundAmount(limits, amount, note);
  if (problem) throw new Error(problem);
  const refundId = crypto.randomUUID();
  order.refunds.push({
    id: refundId,
    status: "succeeded",
    statusLabel: statusLabel("succeeded"),
    amountLabel: formatWon(amount),
    reason,
    createdLabel: nowLabel(),
  });
  payment.refundedAmount += amount;
  payment.refundableAmount -= amount;
  payment.refundedLabel = formatWon(payment.refundedAmount);
  const paymentStatus = payment.refundableAmount
    ? "partially_refunded"
    : "refunded";
  if (!payment.refundableAmount) {
    payment.status = "cancelled";
    payment.statusLabel = statusLabel("cancelled");
  }
  Object.assign(order, {
    status: "refunded",
    statusLabel: statusLabel("refunded"),
    paymentStatus,
    paymentLabel: statusLabel(paymentStatus),
    canRequestRefund: false,
    refundQuote: null,
  });
  const request = db.refundRequests.find((item) => item.orderId === order.id);
  if (request) request.refundedLabel = payment.refundedLabel;
  order.history.push({
    id: crypto.randomUUID(),
    action: "환불 완료",
    createdLabel: nowLabel(),
  });
  const { customerEmail: _email, itemTitle: _title, ...view } = payment;
  order.payment = structuredClone(view);
  const enrollment = db.enrollments.find((item) => item.orderId === order.id);
  if (enrollment)
    Object.assign(enrollment, {
      status: "revoked",
      statusLabel: statusLabel("revoked"),
    });
  const purchase = db.purchases.find((item) => item.orderId === order.id);
  if (purchase)
    Object.assign(purchase, {
      status: "revoked",
      statusLabel: statusLabel("revoked"),
    });
  return refundId;
}

export const adminOrders = {
  findAll: mockApi<AdminOrdersAPI["findAll"]>((db, filter, page) =>
    list(db.orders, filter, page),
  ),
  find: mockApi<AdminOrdersAPI["find"]>((db, id) => findItem(db.orders, id)),
  cancel: mockApi<AdminOrdersAPI["cancel"]>((db, id) => {
    const order = findItem(db.orders, id);
    if (order.status !== "pending")
      throw new Error("결제 대기 주문만 취소할 수 있습니다.");
    Object.assign(order, {
      status: "cancelled",
      statusLabel: statusLabel("cancelled"),
      canRequestRefund: false,
    });
    order.history.push({
      id: crypto.randomUUID(),
      action: "주문 취소",
      createdLabel: nowLabel(),
    });
  }),
  refund: mockApi<AdminOrdersAPI["refund"]>((db, input) =>
    applyRefund(db, input.orderId, input.reason, input.amount),
  ),
  expire: mockApi<AdminOrdersAPI["expire"]>((db) => {
    const pending = db.orders.filter((order) => order.status === "pending");
    pending.forEach((order) =>
      Object.assign(order, {
        status: "expired",
        statusLabel: statusLabel("expired"),
      }),
    );
    return pending.length;
  }),
} satisfies AdminOrdersAPI;
