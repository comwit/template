import type { ListFilter } from "@/lib/commerce";
import type { ReviewRow } from "@/lib/content";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type { ReviewRow } from "@/lib/content";
export type ReviewChange = {
  status?: "visible" | "hidden";
  featured?: boolean;
  /** 비우면 답글을 지운다. */
  reply?: string;
};
export interface AdminReviewsAPI {
  findAll(
    filter: ListFilter,
    pageable: PageRequest,
  ): Promise<Pageable<ReviewRow>>;
  manage(id: string, change: ReviewChange): Promise<void>;
}
