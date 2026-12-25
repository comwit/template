"use server";
import { createAction } from "@/lib/utils";
import { reviewSchema } from "@/lib/content";
import { requireCustomer } from "@/server/auth";
import { commerceAction } from "@/server/commerce";
import { reviewRepository } from "@/server/repository";
import type { ReviewInput } from "../types";
async function _write(input: ReviewInput): Promise<void> {
  return commerceAction(async () => {
    const customer = await requireCustomer();
    await reviewRepository.write(reviewSchema.parse(input), customer.id);
  });
}
export const write = createAction(_write);
