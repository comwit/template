import type { StorefrontDocument } from "@/lib/storefront";
export type { StorefrontDocument } from "@/lib/storefront";
export interface AdminStorefrontAPI {
  find(): Promise<StorefrontDocument>;
  save(input: StorefrontDocument): Promise<void>;
}
