import type { AdminStorefrontAPI } from "@/services/admin/api/storefront";
import { storefrontSchema } from "@/lib/storefront";
import { mockApi } from "../runtime";
export const adminStorefront = {
  find: mockApi<AdminStorefrontAPI["find"]>((db) => db.storefront),
  save: mockApi<AdminStorefrontAPI["save"]>((db, input) => {
    db.storefront = storefrontSchema.parse(input);
  }),
} satisfies AdminStorefrontAPI;
