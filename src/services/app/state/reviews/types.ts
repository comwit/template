import type { Query } from "@comwit/state";
import type {
  OrderReview,
  ReviewFilter,
  ReviewInput,
  ReviewSummary,
  ReviewView,
} from "@/lib/content";
import type { ImageAsset } from "@/lib/image";
import type { Pageable } from "@/server/repository/types";
export type * from "@/lib/content";
export type ReviewArgs = {
  productId: string;
  filter: ReviewFilter;
  page: number;
};
export type ReviewsState = {
  list: Query<Pageable<ReviewView>, ReviewArgs>;
  summary: Query<ReviewSummary | null, string>;
  /** 주문 번호로 부르는, 줄마다 리뷰를 쓸 수 있는지. */
  order: Query<OrderReview[], string>;
  isSaving: boolean;
  error: string | null;
};
export type ReviewsActions = {
  /** 저장했으면 true. */
  write(input: ReviewInput): Promise<boolean>;
  /** 사진을 줄여 올린다. 실패하면 null 이고 이유는 `error` 에 있다. */
  uploadPhoto(orderItemId: string, file: File): Promise<ImageAsset | null>;
};
