import type * as Types from "@/lib/commerce";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type * from "@/lib/commerce";
import type { WidgetSettings } from "@/lib/payment-widget";
export type { WidgetSettings };
export interface CheckoutAPI {
  widget(): Promise<WidgetSettings | null>;
  prepare(request: Types.CheckoutInput): Promise<Types.CheckoutView>;
  confirm(request: Types.ConfirmInput): Promise<Types.OrderView>;
}
