"use server";
import { createAction } from "@/lib/utils";
import { entityId } from "@/lib/commerce";
import { commerceAction, presentReviewSummary } from "@/server/commerce";
import { reviewRepository } from "@/server/repository";
import type { ReviewSummary } from "../types";
async function _summary(productId: string): Promise<ReviewSummary> {
  return commerceAction(async () =>
    presentReviewSummary(
      await reviewRepository.summary(entityId.parse(productId)),
    ),
  );
}
export const summary = createAction(_summary);
