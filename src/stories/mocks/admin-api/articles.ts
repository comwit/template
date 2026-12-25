import type { AdminArticlesAPI } from "@/services/admin/api/articles";
import { articleRow, drop, put } from "../content";
import { findItem, list, mockApi } from "../runtime";
export const adminArticles = {
  findAll: mockApi<AdminArticlesAPI["findAll"]>((db, filter, page) =>
    list(db.content.articles.map(articleRow), filter, page),
  ),
  find: mockApi<AdminArticlesAPI["find"]>((db, id) =>
    findItem(db.content.articles, id),
  ),
  save: mockApi<AdminArticlesAPI["save"]>((db, input) =>
    put(db.content.articles, input),
  ),
  remove: mockApi<AdminArticlesAPI["remove"]>((db, id) =>
    drop(db.content.articles, id),
  ),
} satisfies AdminArticlesAPI;
