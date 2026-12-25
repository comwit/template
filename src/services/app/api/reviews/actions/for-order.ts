"use server";
import { createAction } from "@/lib/utils";
import { entityId } from "@/lib/commerce";
import { requireCustomer } from "@/server/auth";
import { commerceAction } from "@/server/commerce";
import { reviewRepository } from "@/server/repository";
import type { OrderReview } from "../types";
async function _forOrder(orderId: string): Promise<OrderReview[]> {
  return commerceAction(async () => {
    const customer = await requireCustomer();
    const rows = await reviewRepository.findByOrder(
      entityId.parse(orderId),
      customer.id,
    );
    return rows.map(({ orderItemId, writable, review }) => ({
      orderItemId,
      writable: Boolean(writable),
      mine: review && {
        rating: review.rating,
        content: review.content,
        images: JSON.parse(review.images),
        attributes: JSON.parse(review.attributes),
      },
    }));
  });
}
export const forOrder = createAction(_forOrder);
