"use server";
import { createAction } from "@/lib/utils";
import { pageSchema } from "@/lib/commerce";
import { commerceAction, presentArticle } from "@/server/commerce";
import { articleRepository } from "@/server/repository";
import type { PageRequest, Pageable } from "@/server/repository/types";
import type { ArticleCard } from "../types";
async function _findAll(pageable: PageRequest): Promise<Pageable<ArticleCard>> {
  return commerceAction(async () => {
    const result = await articleRepository.findVisible(
      pageSchema.parse(pageable),
    );
    return { ...result, items: result.items.map(presentArticle) };
  });
}
export const findAll = createAction(_findAll);
