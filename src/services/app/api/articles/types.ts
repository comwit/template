import type { ArticleCard, ArticleView } from "@/lib/content";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type { ArticleCard, ArticleView } from "@/lib/content";
export interface ArticlesAPI {
  findAll(pageable: PageRequest): Promise<Pageable<ArticleCard>>;
  /** 공개하지 않았거나 없는 주소는 null. */
  find(slug: string): Promise<ArticleView | null>;
}
