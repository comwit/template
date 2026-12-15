import "server-only";
import { config } from "@/server/config";
import { paymentReadiness } from "./policy";
export { paymentReadiness } from "./policy";
export class PaymentConfigurationError extends Error {
  constructor() {
    super("PAYMENT_NOT_CONFIGURED");
  }
}
export function getTossPaymentSetup() {
  const result = paymentReadiness(config);
  if (!result.approvalReady && !result.previewAvailable) return null;
  return {
    mode: result.mode as "test" | "live",
    clientKey: config.TOSS_CLIENT_KEY!.trim(),
    approvalReady: result.approvalReady,
  };
}
export function requireTossPaymentConfiguration() {
  if (!paymentReadiness(config).approvalReady)
    throw new PaymentConfigurationError();
  return {
    mode: config.PAYMENT_MODE as "test" | "live",
    clientKey: config.TOSS_CLIENT_KEY!.trim(),
    secretKey: config.TOSS_SECRET_KEY!.trim(),
    mid: config.TOSS_MID!.trim(),
    appUrl: new URL(config.APP_URL!).origin,
  };
}
export type TrustedPaymentOrder = {
  orderId: string;
  amount: number;
  mode: "test" | "live";
  idempotencyKey: string;
};
/** Call only after repository ownership/expiry/idempotency checks, with persisted totals.
 * Does not mark an order paid: persist the verified result atomically in the repository.
 * Timeouts/ambiguous responses require reconciliation, never a fresh charge request.
 */
export async function confirmTossPayment(
  input: { orderId: string; amount: number; paymentKey: string },
  order: TrustedPaymentOrder,
) {
  const settings = requireTossPaymentConfiguration();
  if (
    order.mode !== settings.mode ||
    input.orderId !== order.orderId ||
    input.amount !== order.amount ||
    !Number.isSafeInteger(order.amount) ||
    order.amount <= 0 ||
    !order.idempotencyKey ||
    !input.paymentKey ||
    input.paymentKey.length > 200
  )
    throw new Error("PAYMENT_ORDER_MISMATCH");
  const response = await fetch(
    "https://api.tosspayments.com/v1/payments/confirm",
    {
      method: "POST",
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(settings.secretKey + ":").toString("base64")}`,
        "Idempotency-Key": order.idempotencyKey,
      },
      body: JSON.stringify({
        orderId: input.orderId,
        amount: input.amount,
        paymentKey: input.paymentKey,
      }),
    },
  );
  if (!response.ok) throw new Error("PAYMENT_CONFIRMATION_FAILED");
  const payment = await response.json();
  if (
    payment.status !== "DONE" ||
    payment.mId !== settings.mid ||
    payment.currency !== "KRW" ||
    payment.orderId !== order.orderId ||
    payment.paymentKey !== input.paymentKey ||
    payment.totalAmount !== order.amount ||
    payment.balanceAmount !== order.amount
  )
    throw new Error("PAYMENT_RESPONSE_MISMATCH");
  return {
    paymentKey: input.paymentKey,
    orderId: order.orderId,
    amount: order.amount,
    mode: settings.mode,
  };
}
