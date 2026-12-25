"use server";
import { createAction } from "@/lib/utils";
import { blockProductIds, articleSchema } from "@/lib/content";
import { requireAdmin } from "@/server/auth";
import { commerceAction } from "@/server/commerce";
import { catalogRepository, articleRepository } from "@/server/repository";
import type { ArticleInput } from "../types";
async function _save(input: ArticleInput): Promise<string> {
  return commerceAction(async () => {
    const actor = await requireAdmin();
    const value = articleSchema.parse(input);
    await catalogRepository.ensureProducts(blockProductIds(value.body));
    return articleRepository.save(value, actor.id);
  });
}
export const save = createAction(_save);
