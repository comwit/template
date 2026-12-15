import type { Query } from "@comwit/state";
import type { StorefrontInput, StorefrontView } from "@/lib/storefront";
export type DomainState = {
  data: Query<StorefrontInput | null>;
  isSaving: boolean;
  error: string | null;
};
export type DomainActions = {
  refresh(): Promise<void>;
  save(input: StorefrontInput): Promise<void>;
};
