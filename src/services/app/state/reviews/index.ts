"use client";
export * from "./types";
import { create } from "@comwit/state";
import { writeActions } from "./actions/write";
import { reviews } from "./model";
import type { ReviewsActions, ReviewsState } from "./types";
export const useReviews = create<ReviewsState, ReviewsActions>(reviews, {
  actions: [writeActions],
});
