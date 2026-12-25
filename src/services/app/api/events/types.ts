import type { EventCard, EventView } from "@/lib/content";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type { EventCard, EventView } from "@/lib/content";
export interface EventsAPI {
  findAll(pageable: PageRequest): Promise<Pageable<EventCard>>;
  /** 공개하지 않았거나 없는 주소는 null. */
  find(slug: string): Promise<EventView | null>;
}
