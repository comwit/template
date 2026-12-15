"use server";
import { createAction } from "@/lib/utils";
import { requireAdmin } from "@/server/auth";
import { storefrontRepository } from "@/server/repository";
import { storefrontSchema, emptyStorefront } from "@/lib/storefront";
import { commerceAction } from "@/server/commerce";
async function _find() {
  return commerceAction(async () => {
    await requireAdmin();
    const raw = await storefrontRepository.find();
    return raw ? storefrontSchema.parse(JSON.parse(raw)) : emptyStorefront();
  });
}
export const find = createAction(_find);
