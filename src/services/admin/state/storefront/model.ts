import { model, query } from "@comwit/state";
import { adminStorefront } from "@/services/admin/api/storefront";
import type { DomainState } from "./types";
export const domain = model<DomainState>({
  data: query({ initialData: null, queryFn: () => adminStorefront.find() }),
  isSaving: false,
  error: null,
});
