"use client";
export * from "./types";
import { create } from "@comwit/state";
import { manageActions } from "./actions/manage";
import { reviews } from "./model";
import type { ReviewsActions, ReviewsState } from "./types";
export const useAdminReviews = create<ReviewsState, ReviewsActions>(reviews, {
  actions: [manageActions],
});
