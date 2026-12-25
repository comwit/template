import { model, query, type QuerySeedContext } from "@comwit/state";
import { emptyPage } from "@/lib/commerce";
import type { Pageable } from "@/server/repository/types";
import { notices as api } from "../source";
import type { FaqView, NoticeCard, NoticesState, NoticeView } from "./types";
export const notices = model<NoticesState>({
  list: query<Pageable<NoticeCard>, number>({
    initialData: emptyPage<NoticeCard>(),
    queryFn: (page) => api.findAll({ page, limit: 20 }),
  }),
  faqs: query<FaqView[]>({ initialData: [], queryFn: () => api.faqs() }),
  detail: query<NoticeView | null, string, NoticeCard>({
    initialData: null,
    queryFn: (id) => api.find(id),
    seed: (id, { state }: QuerySeedContext<NoticesState>) =>
      state.list.data.items.find((item) => item.id === id),
  }),
});
