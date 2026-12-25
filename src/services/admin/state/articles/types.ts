import type { Query } from "@comwit/state";
import type { ListFilter } from "@/lib/commerce";
import type { ArticleDraft, ArticleRow } from "@/lib/content";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type ListArgs = { filter: ListFilter; pageable: PageRequest };
export type ArticlesState = {
  list: Query<Pageable<ArticleRow>, ListArgs>;
  filter: ListFilter;
  page: number;
  draft: ArticleDraft;
  editorOpen: boolean;
  isSaving: boolean;
  error: string | null;
};
export type ArticlesActions = {
  setFilter(filter: Partial<ListFilter>): void;
  setPage(page: number): void;
  refresh(): Promise<void>;
  openNew(): void;
  edit(id: string): Promise<void>;
  close(): void;
  setDraft(draft: ArticleDraft): void;
  save(): Promise<void>;
  remove(id: string): Promise<void>;
};
