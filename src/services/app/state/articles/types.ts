import type { Query } from "@comwit/state";
import type { ArticleCard, ArticleView } from "@/lib/content";
import type { Pageable } from "@/server/repository/types";
export type { ArticleCard, ArticleView } from "@/lib/content";
export type ArticlesState = {
  /** 쪽 번호로 부르는 목록. */
  list: Query<Pageable<ArticleCard>, number>;
  /** 주소로 부르는 상세. 목록에서 오면 제목과 사진이 먼저 나온다. */
  detail: Query<ArticleView | null, string, ArticleCard>;
};
export type ArticlesActions = { refresh(): Promise<void> };
