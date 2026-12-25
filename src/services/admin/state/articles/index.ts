"use client";
export * from "./types";
import { create } from "@comwit/state";
import { manageActions } from "./actions/manage";
import { articles } from "./model";
import type { ArticlesActions, ArticlesState } from "./types";
export const useAdminArticles = create<ArticlesState, ArticlesActions>(
  articles,
  {
    actions: [manageActions],
  },
);
