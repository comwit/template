import { keepPreviousData, model, query } from "@comwit/state";
import { emptyPage } from "@/lib/commerce";
import { freshEvent, type EventRow } from "@/lib/content";
import { adminEvents } from "@/services/admin/api/events";
import type { Pageable } from "@/server/repository/types";
import type { ListArgs, EventsState } from "./types";
export const events = model<EventsState>({
  list: query<Pageable<EventRow>, ListArgs>({
    initialData: emptyPage<EventRow>(),
    queryFn: ({ filter, pageable }) => adminEvents.findAll(filter, pageable),
    placeholderData: keepPreviousData,
  }),
  filter: { search: "", status: "" },
  page: 1,
  draft: freshEvent(),
  editorOpen: false,
  isSaving: false,
  error: null,
});
