import type { ListFilter } from "@/lib/commerce";
import type { ArticleInput, ArticleRow } from "@/lib/content";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type { ArticleInput, ArticleRow } from "@/lib/content";
export interface AdminArticlesAPI {
  findAll(
    filter: ListFilter,
    pageable: PageRequest,
  ): Promise<Pageable<ArticleRow>>;
  find(id: string): Promise<ArticleInput>;
  save(input: ArticleInput): Promise<string>;
  remove(id: string): Promise<void>;
}
