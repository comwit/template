import { keepPreviousData, model, query } from "@comwit/state";
import { emptyPage } from "@/lib/commerce";
import type { Pageable } from "@/server/repository/types";
import { reviews as api } from "../source";
import type {
  OrderReview,
  ReviewArgs,
  ReviewsState,
  ReviewSummary,
  ReviewView,
} from "./types";
export const reviews = model<ReviewsState>({
  list: query<Pageable<ReviewView>, ReviewArgs>({
    initialData: emptyPage<ReviewView>(),
    queryFn: ({ productId, filter, page }) =>
      api.findAll(productId, filter, { page, limit: 10 }),
    placeholderData: keepPreviousData,
  }),
  summary: query<ReviewSummary | null, string>({
    initialData: null,
    queryFn: (productId) => api.summary(productId),
  }),
  order: query<OrderReview[], string>({
    initialData: [],
    queryFn: (orderId) => api.forOrder(orderId),
  }),
  isSaving: false,
  error: null,
});
