import { reviewRange } from "@/lib/content";
import type { ReviewsAPI } from "@/services/app/api/reviews";
import { findItem, list, mockApi } from "../runtime";
const noUpload = () => {
  throw new Error("스토리북에서는 실제 파일을 업로드하지 않습니다.");
};
export const reviews = {
  findAll: mockApi<ReviewsAPI["findAll"]>(
    (db, productId, { photoOnly, field, value }, page) => {
      const range = reviewRange(field, value);
      return list(
        db.content.reviews.filter((review) => {
          const answer = review.attributes.find((item) => item.name === field);
          return (
            review.productId === productId &&
            review.status === "visible" &&
            (!photoOnly || review.images.length > 0) &&
            (!field ||
              (range
                ? parseInt(answer?.value ?? "") >= range.min &&
                  parseInt(answer?.value ?? "") <= range.max
                : answer?.value === value))
          );
        }),
        { search: "", status: "" },
        page,
      );
    },
  ),
  summary: mockApi<ReviewsAPI["summary"]>((db, productId) => {
    const shown = db.content.reviews.filter(
      (review) => review.productId === productId && review.status === "visible",
    );
    const average =
      shown.reduce((sum, review) => sum + review.rating, 0) /
      (shown.length || 1);
    return {
      total: shown.length,
      average,
      averageLabel: average.toFixed(1),
      photos: shown.filter((review) => review.images.length > 0).length,
    };
  }),
  forOrder: mockApi<ReviewsAPI["forOrder"]>((db, orderId) => {
    const order = findItem(db.orders, orderId);
    return order.items.map((item) => ({
      orderItemId: item.id,
      writable: ["shipped", "delivered"].includes(order.fulfillmentStatus),
      mine: null,
    }));
  }),
  write: mockApi<ReviewsAPI["write"]>(() => undefined),
  preparePhoto: mockApi<ReviewsAPI["preparePhoto"]>(noUpload),
  completePhoto: mockApi<ReviewsAPI["completePhoto"]>(noUpload),
} satisfies ReviewsAPI;
