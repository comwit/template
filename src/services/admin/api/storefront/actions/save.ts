"use server";
import { createAction } from "@/lib/utils";
import { requireAdmin } from "@/server/auth";
import { storefrontRepository, catalogRepository } from "@/server/repository";
import { storefrontSchema, type StorefrontInput } from "@/lib/storefront";
import { commerceAction } from "@/server/commerce";
async function _save(input: StorefrontInput) {
  return commerceAction(async () => {
    await requireAdmin();
    const value = storefrontSchema.parse(input);
    for (const id of new Set(
      value.collections.flatMap((section) => section.productIds),
    ))
      await catalogRepository.findById(id);
    await storefrontRepository.save(value);
  });
}
export const save = createAction(_save);
