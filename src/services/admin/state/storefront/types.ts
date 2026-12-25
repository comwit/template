import type { Query } from "@comwit/state";
import type { StorefrontDocument } from "@/lib/storefront";
export type DomainState = {
  data: Query<StorefrontDocument | null>;
  isSaving: boolean;
  error: string | null;
};
export type DomainActions = {
  refresh(): Promise<void>;
  save(input: StorefrontDocument): Promise<void>;
};
