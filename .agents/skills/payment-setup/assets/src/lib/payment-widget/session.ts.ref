import type { WidgetOrder, WidgetSession, WidgetSettings } from "./types";

/** One mount owns its SDK handles. Cleanup also catches late asynchronous mounts. */
export function mountPaymentWidget(
  settings: WidgetSettings,
  amount: number,
  selectors: readonly [string, string],
  rendered: () => void,
  ready: (session: WidgetSession | null) => void,
  failed: () => void,
) {
  let closed = false;
  let requesting = false;
  const parts = new Set<{ destroy(): Promise<void> }>();
  function release() {
    closed = true;
    for (const part of parts) void part.destroy().catch(() => {});
    parts.clear();
  }
  async function own<T extends { destroy(): Promise<void> }>(
    pending: Promise<T>,
  ) {
    const part = await pending;
    if (closed) await part.destroy();
    else parts.add(part);
    return part;
  }
  async function init() {
    if (!Number.isSafeInteger(amount) || amount <= 0)
      throw new Error("INVALID_AMOUNT");
    const { loadTossPayments } = await import("@tosspayments/tosspayments-sdk");
    if (closed) return;
    const sdk = await loadTossPayments(settings.clientKey);
    if (closed) return;
    const widgets = sdk.widgets({ customerKey: settings.customerKey });
    await widgets.setAmount({ currency: "KRW", value: amount });
    if (closed) return;
    const [, agreement] = await Promise.all([
      own(
        widgets.renderPaymentMethods({
          selector: selectors[0],
          variantKey: "DEFAULT",
        }),
      ),
      own(
        widgets.renderAgreement({
          selector: selectors[1],
          variantKey: "AGREEMENT",
        }),
      ),
    ]);
    if (closed) return;
    // The SDK may not emit an initial event for its default/preselected terms.
    // Let requestPayment validate that initial state; never invent consent.
    let agreed: boolean | undefined;
    const session: WidgetSession = {
      ...settings,
      amount,
      async request(order: WidgetOrder) {
        if (closed || requesting || agreed === false || !settings.approvalReady)
          throw new Error("결제 준비 상태와 필수 약관 동의를 확인해주세요.");
        if (
          order.amount !== amount ||
          order.clientKey !== settings.clientKey ||
          order.customerKey !== settings.customerKey ||
          order.mode !== settings.mode
        )
          throw new Error(
            "주문 정보가 변경됐습니다. 주문서를 다시 확인해주세요.",
          );
        requesting = true;
        try {
          await widgets.requestPayment({
            orderId: order.orderId,
            orderName: order.orderName.slice(0, 100),
            successUrl: order.successUrl,
            failUrl: order.failUrl,
            ...(order.customerEmail
              ? { customerEmail: order.customerEmail }
              : {}),
          });
        } finally {
          requesting = false;
        }
      },
    };
    ready(settings.approvalReady ? session : null);
    agreement.on("agreementStatusChange", (status) => {
      if (closed) return;
      agreed = status.agreedRequiredTerms;
      ready(agreed && settings.approvalReady ? session : null);
    });
    rendered();
  }
  void init().catch(() => {
    if (!closed) {
      release();
      ready(null);
      failed();
    }
  });
  return release;
}
