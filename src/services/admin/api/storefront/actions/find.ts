"use server";
import { createAction } from "@/lib/utils";
import { requireAdmin } from "@/server/auth";
import { storefrontRepository } from "@/server/repository";
import { storefrontDocument } from "@/lib/storefront";
import { commerceAction } from "@/server/commerce";
async function _find() {
  return commerceAction(async () => {
    await requireAdmin();
    return storefrontDocument(await storefrontRepository.find());
  });
}
export const find = createAction(_find);
