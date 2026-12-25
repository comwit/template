import type { Query } from "@comwit/state";
import type { ListFilter } from "@/lib/commerce";
import type { EventDraft, EventRow } from "@/lib/content";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type ListArgs = { filter: ListFilter; pageable: PageRequest };
export type EventsState = {
  list: Query<Pageable<EventRow>, ListArgs>;
  filter: ListFilter;
  page: number;
  draft: EventDraft;
  editorOpen: boolean;
  isSaving: boolean;
  error: string | null;
};
export type EventsActions = {
  setFilter(filter: Partial<ListFilter>): void;
  setPage(page: number): void;
  refresh(): Promise<void>;
  openNew(): void;
  edit(id: string): Promise<void>;
  close(): void;
  setDraft(draft: EventDraft): void;
  save(): Promise<void>;
  remove(id: string): Promise<void>;
};
