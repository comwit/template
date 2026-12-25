import { model, query, type QuerySeedContext } from "@comwit/state";
import { emptyPage } from "@/lib/commerce";
import type { Pageable } from "@/server/repository/types";
import { events as api } from "../source";
import type { EventCard, EventsState, EventView } from "./types";
export const events = model<EventsState>({
  list: query<Pageable<EventCard>, number>({
    initialData: emptyPage<EventCard>(),
    queryFn: (page) => api.findAll({ page, limit: 20 }),
  }),
  detail: query<EventView | null, string, EventCard>({
    initialData: null,
    queryFn: (slug) => api.find(slug),
    seed: (slug, { state }: QuerySeedContext<EventsState>) =>
      state.list.data.items.find((item) => item.slug === slug),
  }),
});
