import type { Query } from "@comwit/state";
import type { EventCard, EventView } from "@/lib/content";
import type { Pageable } from "@/server/repository/types";
export type { EventCard, EventView } from "@/lib/content";
export type EventsState = {
  /** 쪽 번호로 부르는 목록. */
  list: Query<Pageable<EventCard>, number>;
  /** 주소로 부르는 상세. 목록에서 오면 제목과 사진이 먼저 나온다. */
  detail: Query<EventView | null, string, EventCard>;
};
export type EventsActions = { refresh(): Promise<void> };
