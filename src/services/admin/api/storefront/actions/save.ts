"use server";
import { createAction } from "@/lib/utils";
import { requireAdmin } from "@/server/auth";
import { storefrontRepository, catalogRepository } from "@/server/repository";
import {
  sectionsOf,
  storefrontSchema,
  type StorefrontDocument,
} from "@/lib/storefront";
import { commerceAction } from "@/server/commerce";
async function _save(input: StorefrontDocument) {
  return commerceAction(async () => {
    await requireAdmin();
    const { collections, sections, ...content } = storefrontSchema.parse(input);
    const value = {
      ...content,
      sections: sectionsOf({ collections, sections }),
    };
    await catalogRepository.ensureProducts([
      ...new Set(value.sections.flatMap((section) => section.productIds)),
    ]);
    await storefrontRepository.save(value);
  });
}
export const save = createAction(_save);
