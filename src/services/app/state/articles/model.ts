import { model, query, type QuerySeedContext } from "@comwit/state";
import { emptyPage } from "@/lib/commerce";
import type { Pageable } from "@/server/repository/types";
import { articles as api } from "../source";
import type { ArticleCard, ArticlesState, ArticleView } from "./types";
export const articles = model<ArticlesState>({
  list: query<Pageable<ArticleCard>, number>({
    initialData: emptyPage<ArticleCard>(),
    queryFn: (page) => api.findAll({ page, limit: 20 }),
  }),
  detail: query<ArticleView | null, string, ArticleCard>({
    initialData: null,
    queryFn: (slug) => api.find(slug),
    seed: (slug, { state }: QuerySeedContext<ArticlesState>) =>
      state.list.data.items.find((item) => item.slug === slug),
  }),
});
