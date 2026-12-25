import type {
  OrderReview,
  ReviewFilter,
  ReviewInput,
  ReviewSummary,
  ReviewView,
} from "@/lib/content";
import type { ImageAsset } from "@/lib/image";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type {
  OrderReview,
  ReviewFilter,
  ReviewInput,
  ReviewSummary,
  ReviewView,
} from "@/lib/content";
export type PhotoTicket = {
  id: string;
  url: string;
  method: "GET" | "HEAD" | "PUT" | "DELETE";
  headers: Record<string, string>;
};
export interface ReviewsAPI {
  findAll(
    productId: string,
    filter: ReviewFilter,
    pageable: PageRequest,
  ): Promise<Pageable<ReviewView>>;
  /** 거르기 전 전체 리뷰의 수와 평균. */
  summary(productId: string): Promise<ReviewSummary>;
  /** 내 주문의 줄마다 리뷰를 쓸 수 있는지. */
  forOrder(orderId: string): Promise<OrderReview[]>;
  write(input: ReviewInput): Promise<void>;
  /** 리뷰를 쓸 수 있는 주문 줄이 있어야 사진을 올린다. */
  preparePhoto(orderItemId: string, contentType: string): Promise<PhotoTicket>;
  completePhoto(
    id: string,
    width: number,
    height: number,
    thumbId?: string,
  ): Promise<ImageAsset>;
}
