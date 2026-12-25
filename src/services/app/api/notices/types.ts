import type { FaqView, NoticeCard, NoticeView } from "@/lib/content";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type { FaqView, NoticeCard, NoticeView } from "@/lib/content";
export interface NoticesAPI {
  findAll(pageable: PageRequest): Promise<Pageable<NoticeCard>>;
  find(id: string): Promise<NoticeView | null>;
  /** 자주 묻는 것 전체. 관리자가 정한 순서다. */
  faqs(): Promise<FaqView[]>;
}
