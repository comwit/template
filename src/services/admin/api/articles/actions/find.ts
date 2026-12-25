"use server";
import { createAction } from "@/lib/utils";
import { entityId } from "@/lib/commerce";
import { requireAdmin } from "@/server/auth";
import { commerceAction, presentArticleInput } from "@/server/commerce";
import { articleRepository } from "@/server/repository";
import type { ArticleInput } from "../types";
async function _find(id: string): Promise<ArticleInput> {
  return commerceAction(async () => {
    await requireAdmin();
    return presentArticleInput(
      await articleRepository.findById(entityId.parse(id)),
    );
  });
}
export const find = createAction(_find);
