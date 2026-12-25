"use server";
import { createAction } from "@/lib/utils";
import { listFilterSchema, pageSchema, type ListFilter } from "@/lib/commerce";
import { requireAdmin } from "@/server/auth";
import { commerceAction, presentArticleRow } from "@/server/commerce";
import { articleRepository } from "@/server/repository";
import type { PageRequest, Pageable } from "@/server/repository/types";
import type { ArticleRow } from "../types";
async function _findAll(
  filter: ListFilter,
  pageable: PageRequest,
): Promise<Pageable<ArticleRow>> {
  return commerceAction(async () => {
    await requireAdmin();
    const result = await articleRepository.findAll(
      listFilterSchema.parse(filter),
      pageSchema.parse(pageable),
    );
    return { ...result, items: result.items.map(presentArticleRow) };
  });
}
export const findAll = createAction(_findAll);
