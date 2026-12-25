import { keepPreviousData, model, query } from "@comwit/state";
import { emptyPage } from "@/lib/commerce";
import { freshArticle, type ArticleRow } from "@/lib/content";
import { adminArticles } from "@/services/admin/api/articles";
import type { Pageable } from "@/server/repository/types";
import type { ListArgs, ArticlesState } from "./types";
export const articles = model<ArticlesState>({
  list: query<Pageable<ArticleRow>, ListArgs>({
    initialData: emptyPage<ArticleRow>(),
    queryFn: ({ filter, pageable }) => adminArticles.findAll(filter, pageable),
    placeholderData: keepPreviousData,
  }),
  filter: { search: "", status: "" },
  page: 1,
  draft: freshArticle(),
  editorOpen: false,
  isSaving: false,
  error: null,
});
