"use server";
import { createAction } from "@/lib/utils";
import { entityId, pageSchema } from "@/lib/commerce";
import { reviewFilterSchema } from "@/lib/content";
import { commerceAction, presentReview } from "@/server/commerce";
import { reviewRepository } from "@/server/repository";
import type { PageRequest, Pageable } from "@/server/repository/types";
import type { ReviewFilter, ReviewView } from "../types";
async function _findAll(
  productId: string,
  filter: ReviewFilter,
  pageable: PageRequest,
): Promise<Pageable<ReviewView>> {
  return commerceAction(async () => {
    const result = await reviewRepository.findByProduct(
      entityId.parse(productId),
      reviewFilterSchema.parse(filter),
      pageSchema.parse(pageable),
    );
    return { ...result, items: result.items.map(presentReview) };
  });
}
export const findAll = createAction(_findAll);
