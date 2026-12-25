import { articleCard, viewBlocks } from "@/lib/content";
import type { ArticlesAPI } from "@/services/app/api/articles";
import { productMap, visibleArticles } from "../content";
import { list, mockApi } from "../runtime";
const everything = { search: "", status: "" };
export const articles = {
  findAll: mockApi<ArticlesAPI["findAll"]>((db, page) =>
    list(visibleArticles(db).map(articleCard), everything, page),
  ),
  find: mockApi<ArticlesAPI["find"]>((db, slug) => {
    const article = visibleArticles(db).find((item) => item.slug === slug);
    if (!article) return null;
    return {
      ...articleCard(article),
      body: viewBlocks(article.body, productMap(db)),
    };
  }),
} satisfies ArticlesAPI;
