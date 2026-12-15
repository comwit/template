import { checkout as api } from "@/services/app/api/checkout";
import { model, query } from "@comwit/state";
import type { CheckoutState, WidgetSettings } from "./types";
export const checkout = model<CheckoutState>({
  widget: query<WidgetSettings | null, string>({
    initialData: null,
    queryFn: () => api.widget(),
  }),
  checkout: null,
  order: null,
  isSaving: false,
  error: null,
});
