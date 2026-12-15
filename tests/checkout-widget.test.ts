import { beforeEach, it, expect, vi } from "vitest";
import type { WidgetSession } from "@/lib/payment-widget";
import { mountPaymentWidget } from "@/lib/payment-widget/session";

const mock = vi.hoisted(() => ({
  setAmount: vi.fn(),
  requestPayment: vi.fn(),
  renderAgreement: vi.fn(),
  renderPaymentMethods: vi.fn(),
  destroy: vi.fn(),
  on: vi.fn(),
}));
vi.mock("@tosspayments/tosspayments-sdk", () => ({
  loadTossPayments: async () => ({ widgets: () => mock }),
}));
const settings = {
  clientKey: "storybook-only",
  customerKey: "sample-buyer",
  mode: "test",
  approvalReady: true,
} as const;
const order = {
  ...settings,
  id: "internal",
  amount: 26000,
  orderId: "order-example",
  orderName: "예시 상품",
  successUrl: "https://example.test/success",
  failUrl: "https://example.test/fail",
  customerEmail: "shop@example.test",
};
beforeEach(() => {
  vi.resetAllMocks();
  mock.destroy.mockResolvedValue(undefined);
  mock.renderPaymentMethods.mockResolvedValue({ destroy: mock.destroy });
  mock.renderAgreement.mockResolvedValue({
    destroy: mock.destroy,
    on: mock.on,
  });
});
it("sets the KRW amount before rendering both widgets, gates consent and disposes both UI handles", async () => {
  const ready = vi.fn<(session: WidgetSession | null) => void>();
  const rendered = vi.fn();
  const dispose = mountPaymentWidget(
    settings,
    26000,
    ["#pay", "#agree"],
    rendered,
    ready,
    vi.fn(),
  );
  await vi.waitFor(() => expect(rendered).toHaveBeenCalledOnce());
  expect(mock.setAmount).toHaveBeenCalledWith({
    currency: "KRW",
    value: 26000,
  });
  expect(mock.setAmount.mock.invocationCallOrder[0]).toBeLessThan(
    mock.renderPaymentMethods.mock.invocationCallOrder[0],
  );
  expect(mock.renderPaymentMethods).toHaveBeenCalledWith({
    selector: "#pay",
    variantKey: "DEFAULT",
  });
  expect(mock.renderAgreement).toHaveBeenCalledWith({
    selector: "#agree",
    variantKey: "AGREEMENT",
  });
  expect(ready).toHaveBeenCalledOnce();
  const consent = mock.on.mock.calls[0][1];
  consent({ agreedRequiredTerms: true });
  const session = ready.mock.calls[0][0]!;
  await session.request(order);
  expect(mock.requestPayment).toHaveBeenCalledWith({
    orderId: order.orderId,
    orderName: order.orderName,
    successUrl: order.successUrl,
    failUrl: order.failUrl,
    customerEmail: order.customerEmail,
  });
  consent({ agreedRequiredTerms: false });
  expect(ready).toHaveBeenLastCalledWith(null);
  await expect(session.request(order)).rejects.toThrow("약관");
  dispose();
  expect(mock.destroy).toHaveBeenCalledTimes(2);
  expect(mock.requestPayment).toHaveBeenCalledOnce();
});
it("releases partial mounts when the agreement widget fails", async () => {
  mock.renderAgreement.mockRejectedValueOnce(new Error("rejected"));
  const failure = vi.fn();
  const release = mountPaymentWidget(
    settings,
    26000,
    ["#pay", "#agree"],
    vi.fn(),
    vi.fn(),
    failure,
  );
  await vi.waitFor(() => expect(failure).toHaveBeenCalledOnce());
  release();
  expect(mock.destroy).toHaveBeenCalledOnce();
  expect(mock.requestPayment).not.toHaveBeenCalled();
});

it("renders preview but never enables payment when merchant settings are incomplete", async () => {
  const ready = vi.fn();
  const rendered = vi.fn();
  const release = mountPaymentWidget(
    { ...settings, approvalReady: false },
    26000,
    ["#preview-pay", "#preview-agree"],
    rendered,
    ready,
    vi.fn(),
  );
  await vi.waitFor(() => expect(rendered).toHaveBeenCalledOnce());
  mock.on.mock.calls[0][1]({ agreedRequiredTerms: true });
  expect(ready).toHaveBeenLastCalledWith(null);
  expect(mock.requestPayment).not.toHaveBeenCalled();
  release();
});
it("rejects a stale amount and a released session after consent", async () => {
  const ready = vi.fn();
  const release = mountPaymentWidget(
    settings,
    26000,
    ["#pay", "#agree"],
    vi.fn(),
    ready,
    vi.fn(),
  );
  await vi.waitFor(() => expect(mock.on).toHaveBeenCalledOnce());
  mock.on.mock.calls[0][1]({ agreedRequiredTerms: true });
  const session = ready.mock.calls.at(-1)![0] as WidgetSession;
  await expect(session.request({ ...order, amount: 27000 })).rejects.toThrow(
    "변경",
  );
  release();
  await expect(session.request(order)).rejects.toThrow("준비");
  expect(mock.requestPayment).not.toHaveBeenCalled();
});
it("destroys handles that resolve after cleanup without publishing a ready session", async () => {
  let resolveMethods!: (value: { destroy: typeof mock.destroy }) => void;
  mock.renderPaymentMethods.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveMethods = resolve;
      }),
  );
  const ready = vi.fn();
  const rendered = vi.fn();
  const release = mountPaymentWidget(
    settings,
    26000,
    ["#pay", "#agree"],
    rendered,
    ready,
    vi.fn(),
  );
  await vi.waitFor(() =>
    expect(mock.renderPaymentMethods).toHaveBeenCalledOnce(),
  );
  release();
  resolveMethods({ destroy: mock.destroy });
  await vi.waitFor(() => expect(mock.destroy).toHaveBeenCalledTimes(2));
  expect(rendered).not.toHaveBeenCalled();
  expect(ready).not.toHaveBeenCalled();
});
it("blocks duplicate payment requests while the SDK request is pending", async () => {
  let finish!: () => void;
  mock.requestPayment.mockImplementationOnce(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  const ready = vi.fn();
  const release = mountPaymentWidget(
    settings,
    26000,
    ["#pay", "#agree"],
    vi.fn(),
    ready,
    vi.fn(),
  );
  await vi.waitFor(() => expect(mock.on).toHaveBeenCalledOnce());
  mock.on.mock.calls[0][1]({ agreedRequiredTerms: true });
  const session = ready.mock.calls.at(-1)![0] as WidgetSession;
  const pending = session.request(order);
  await expect(session.request(order)).rejects.toThrow("준비");
  expect(mock.requestPayment).toHaveBeenCalledOnce();
  finish();
  await pending;
  release();
});

it("does not deadlock on a missing initial agreement event and propagates SDK consent rejection", async () => {
  const ready = vi.fn();
  const rendered = vi.fn();
  const release = mountPaymentWidget(settings, 26000, ["#pay", "#agree"], rendered, ready, vi.fn());
  await vi.waitFor(() => expect(rendered).toHaveBeenCalledOnce());
  const session = ready.mock.calls.at(-1)![0] as WidgetSession;
  expect(session).not.toBeNull();
  mock.requestPayment.mockRejectedValueOnce(new Error("NEED_AGREEMENT_WITH_REQUIRED_TERMS"));
  await expect(session.request(order)).rejects.toThrow("NEED_AGREEMENT_WITH_REQUIRED_TERMS");
  expect(mock.requestPayment).toHaveBeenCalledOnce();
  mock.on.mock.calls[0][1]({ agreedRequiredTerms: false });
  expect(ready).toHaveBeenLastCalledWith(null);
  await expect(session.request(order)).rejects.toThrow("약관");
  expect(mock.requestPayment).toHaveBeenCalledOnce();
  release();
});
