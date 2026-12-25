import type { AdminReviewsAPI } from "@/services/admin/api/reviews";
import { findItem, list, mockApi } from "../runtime";
export const adminReviews = {
  findAll: mockApi<AdminReviewsAPI["findAll"]>((db, filter, page) => {
    const { status } = filter;
    return list(
      db.content.reviews.filter((review) =>
        status === "featured"
          ? review.featured
          : status === "unanswered"
            ? !review.reply
            : !status || review.status === status,
      ),
      { ...filter, status: "" },
      page,
    );
  }),
  manage: mockApi<AdminReviewsAPI["manage"]>((db, id, change) => {
    const review = findItem(db.content.reviews, id);
    if (change.status)
      Object.assign(review, {
        status: change.status,
        statusLabel: change.status === "hidden" ? "숨김" : "공개",
      });
    if (change.featured !== undefined) review.featured = change.featured;
    if (change.reply !== undefined) review.reply = change.reply || null;
  }),
} satisfies AdminReviewsAPI;
