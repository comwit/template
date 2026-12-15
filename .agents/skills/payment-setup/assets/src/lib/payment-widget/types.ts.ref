export type PaymentMode = "test" | "live";
export type WidgetSettings = {
  mode: PaymentMode;
  clientKey: string;
  customerKey: string;
  approvalReady: boolean;
};
export type WidgetOrder = {
  orderId: string;
  orderName: string;
  amount: number;
  clientKey: string;
  customerKey: string;
  mode: PaymentMode;
  successUrl: string;
  failUrl: string;
  customerEmail?: string;
};
export type WidgetSession = WidgetSettings & {
  amount: number;
  request(order: WidgetOrder): Promise<void>;
};
