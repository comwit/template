import { keepPreviousData, model, query } from "@comwit/state";
import { emptyPage } from "@/lib/commerce";
import type { ReviewRow } from "@/lib/content";
import { adminReviews } from "@/services/admin/api/reviews";
import type { Pageable } from "@/server/repository/types";
import type { ListArgs, ReviewsState } from "./types";
export const reviews = model<ReviewsState>({
  list: query<Pageable<ReviewRow>, ListArgs>({
    initialData: emptyPage<ReviewRow>(),
    queryFn: ({ filter, pageable }) => adminReviews.findAll(filter, pageable),
    placeholderData: keepPreviousData,
  }),
  filter: { search: "", status: "" },
  page: 1,
  isSaving: false,
  error: null,
});
