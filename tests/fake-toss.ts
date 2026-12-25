/** 외부로 나가지 않는 가짜 토스. `fetch` 자리에 끼우고, 승인·조회·취소만 흉내 낸다. */
type Payment = {
  paymentKey: string;
  orderId: string;
  mId: string;
  currency: "KRW";
  status: "DONE" | "PARTIAL_CANCELED" | "CANCELED";
  totalAmount: number;
  balanceAmount: number;
  isPartialCancelable: boolean;
  method: string;
  approvedAt: string;
  receipt: null;
  cancels: {
    transactionKey: string;
    cancelReason: string;
    cancelAmount: number;
    cancelStatus: "DONE";
    canceledAt: string;
  }[];
};
export function fakeToss(mId = "fake-mid") {
  const payments = new Map<string, Payment>();
  const seen = new Map<string, Payment>();
  const state = {
    payments,
    /** 취소 요청이 실제로 들어온 횟수. */
    cancelCalls: 0,
    partial: true,
    /** 취소는 됐지만 응답이 끊긴 상황. */
    dropNextResponse: false,
    now: () => new Date(),
  };
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    });
  const cancel = (payment: Payment, cancelAmount: number, cancelReason: string) => {
    payment.balanceAmount -= cancelAmount;
    payment.status = payment.balanceAmount ? "PARTIAL_CANCELED" : "CANCELED";
    payment.cancels.push({
      transactionKey: `fake-tx-${payments.size}-${payment.cancels.length}-${payment.paymentKey}`,
      cancelReason,
      cancelAmount,
      cancelStatus: "DONE",
      canceledAt: state.now().toISOString(),
    });
  };
  async function handle(url: string, init: RequestInit = {}): Promise<Response> {
    const path = new URL(url).pathname.replace("/v1/payments/", "");
    const body = init.body ? JSON.parse(String(init.body)) : {};
    const key = new Headers(init.headers).get("idempotency-key") ?? "";
    if (path === "confirm") {
      const payment: Payment = {
        paymentKey: body.paymentKey,
        orderId: body.orderId,
        mId,
        currency: "KRW",
        status: "DONE",
        totalAmount: body.amount,
        balanceAmount: body.amount,
        isPartialCancelable: state.partial,
        method: "카드",
        approvedAt: state.now().toISOString(),
        receipt: null,
        cancels: [],
      };
      payments.set(body.paymentKey, payment);
      return json(payment);
    }
    const [paymentKey, action] = path.split("/").map(decodeURIComponent);
    const payment = payments.get(paymentKey);
    if (!payment) return json({ code: "NOT_FOUND_PAYMENT" }, 404);
    if (action !== "cancel") return json(payment);
    const repeated = seen.get(key);
    if (repeated) return json(repeated);
    state.cancelCalls++;
    if (body.cancelAmount > payment.balanceAmount)
      return json({ code: "NOT_CANCELABLE_AMOUNT" }, 403);
    if (!state.partial && body.cancelAmount < payment.balanceAmount)
      return json({ code: "NOT_ALLOWED_PARTIAL_REFUND" }, 403);
    cancel(payment, body.cancelAmount, body.cancelReason);
    seen.set(key, payment);
    if (state.dropNextResponse) {
      state.dropNextResponse = false;
      throw new TypeError("fetch failed");
    }
    return json(payment);
  }
  return { ...state, state, handle, cancel };
}
