import type { AdminStorefrontAPI } from "@/services/admin/api/storefront";
import { sectionsOf } from "@/lib/storefront";
import { mockApi } from "../runtime";
export const adminStorefront = {
  find: mockApi<AdminStorefrontAPI["find"]>((db) => {
    const { collections, sections, ...content } = db.storefront;
    return { ...content, sections: sectionsOf({ collections, sections }) };
  }),
  save: mockApi<AdminStorefrontAPI["save"]>((db, input) => {
    db.storefront = { ...input, collections: [] };
  }),
} satisfies AdminStorefrontAPI;
