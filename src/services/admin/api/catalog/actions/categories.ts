"use server";
import { createAction } from "@/lib/utils";
import type * as Types from "../types";
import { commerceAction, presentCategory } from "@/server/commerce";
import { catalogRepository } from "@/server/repository";
import { requireAdmin } from "@/server/auth";
async function _categories(): Promise<Types.CategoryView[]> {
  return commerceAction(async () => {
    await requireAdmin();
    return (await catalogRepository.findCategories()).map(presentCategory);
  });
}
export const categories = createAction(_categories);
