import type { ListFilter } from "@/lib/commerce";
import type { EventInput, EventRow } from "@/lib/content";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type { EventInput, EventRow } from "@/lib/content";
export interface AdminEventsAPI {
  findAll(
    filter: ListFilter,
    pageable: PageRequest,
  ): Promise<Pageable<EventRow>>;
  find(id: string): Promise<EventInput>;
  save(input: EventInput): Promise<string>;
  remove(id: string): Promise<void>;
}
