"use server";
import { createAction } from "@/lib/utils";
import { commerceAction, presentArticle, presentBody } from "@/server/commerce";
import { articleRepository } from "@/server/repository";
import type { ArticleView } from "../types";
async function _find(slug: string): Promise<ArticleView | null> {
  return commerceAction(async () => {
    const row = await articleRepository.findVisibleBySlug(slug);
    return row
      ? { ...presentArticle(row), body: await presentBody(row.body) }
      : null;
  });
}
export const find = createAction(_find);
