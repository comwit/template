import type { Query } from "@comwit/state";
import type { FaqView, NoticeCard, NoticeView } from "@/lib/content";
import type { Pageable } from "@/server/repository/types";
export type { FaqView, NoticeCard, NoticeView } from "@/lib/content";
export type NoticesState = {
  /** 쪽 번호로 부르는 목록. */
  list: Query<Pageable<NoticeCard>, number>;
  faqs: Query<FaqView[]>;
  /** 목록에서 오면 제목이 먼저 나온다. */
  detail: Query<NoticeView | null, string, NoticeCard>;
};
export type NoticesActions = { refresh(): Promise<void> };
