import "server-only";
/** Pure configuration policy; never include configuration values in diagnostics. */
export type PaymentInput = {
  PAYMENT_MODE?: string;
  TOSS_CLIENT_KEY?: string;
  TOSS_SECRET_KEY?: string;
  TOSS_MID?: string;
  APP_URL?: string;
};
export type PaymentField = keyof PaymentInput;
const placeholder = (value: string) =>
  /NOT_CONFIGURED|PLACEHOLDER|REPLACE_ME|YOUR_|_docs_/i.test(value);
export function paymentReadiness(input: PaymentInput) {
  const mode = input.PAYMENT_MODE ?? "test";
  const missing: PaymentField[] = [];
  if (mode !== "test" && mode !== "live") missing.push("PAYMENT_MODE");
  const client = input.TOSS_CLIENT_KEY?.trim() ?? "";
  const secret = input.TOSS_SECRET_KEY?.trim() ?? "";
  const mid = input.TOSS_MID?.trim() ?? "";
  const clientValid = new RegExp(`^${mode}_gck_[A-Za-z0-9_]+$`).test(client);
  if (!clientValid || placeholder(client)) missing.push("TOSS_CLIENT_KEY");
  if (
    !new RegExp(`^${mode}_gsk_[A-Za-z0-9_]+$`).test(secret) ||
    placeholder(secret)
  )
    missing.push("TOSS_SECRET_KEY");
  if (!mid || placeholder(mid)) missing.push("TOSS_MID");
  try {
    const url = new URL(input.APP_URL ?? "");
    if (
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== "/" ||
      (url.protocol !== "https:" &&
        !(
          mode === "test" &&
          url.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
        ))
    )
      throw new Error();
  } catch {
    missing.push("APP_URL");
  }
  return {
    mode,
    missing,
    approvalReady: missing.length === 0,
    previewAvailable: mode === "test" && clientValid,
  };
}
