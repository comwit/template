import type { StorefrontInput, StorefrontView } from "@/lib/storefront";
export type { StorefrontInput, StorefrontView } from "@/lib/storefront";
export interface StorefrontAPI {
  find(): Promise<StorefrontView>;
}
