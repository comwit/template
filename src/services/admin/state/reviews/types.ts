import type { Query } from "@comwit/state";
import type { ListFilter } from "@/lib/commerce";
import type { ReviewRow } from "@/lib/content";
import type { ReviewChange } from "@/services/admin/api/reviews";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type ListArgs = { filter: ListFilter; pageable: PageRequest };
export type ReviewsState = {
  list: Query<Pageable<ReviewRow>, ListArgs>;
  filter: ListFilter;
  page: number;
  isSaving: boolean;
  error: string | null;
};
export type ReviewsActions = {
  setFilter(filter: Partial<ListFilter>): void;
  setPage(page: number): void;
  refresh(): Promise<void>;
  /** 저장했으면 true. */
  manage(id: string, change: ReviewChange): Promise<boolean>;
};
