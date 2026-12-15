import type { StorefrontInput, StorefrontView } from "@/lib/storefront";
export type { StorefrontInput, StorefrontView } from "@/lib/storefront";
export interface AdminStorefrontAPI {
  find(): Promise<StorefrontInput>;
  save(input: StorefrontInput): Promise<void>;
}
