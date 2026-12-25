"use server";
import { createAction } from "@/lib/utils";
import { listFilterSchema, pageSchema, type ListFilter } from "@/lib/commerce";
import { requireAdmin } from "@/server/auth";
import { commerceAction, presentReviewRow } from "@/server/commerce";
import { reviewRepository } from "@/server/repository";
import type { PageRequest, Pageable } from "@/server/repository/types";
import type { ReviewRow } from "../types";
async function _findAll(
  filter: ListFilter,
  pageable: PageRequest,
): Promise<Pageable<ReviewRow>> {
  return commerceAction(async () => {
    await requireAdmin();
    const result = await reviewRepository.findAll(
      listFilterSchema.parse(filter),
      pageSchema.parse(pageable),
    );
    return { ...result, items: result.items.map(presentReviewRow) };
  });
}
export const findAll = createAction(_findAll);
