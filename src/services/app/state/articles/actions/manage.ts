import { action } from "@comwit/state";
import { articles } from "../model";
import type { ArticlesActions } from "../types";
export const manageActions = action<ArticlesActions>(({ state }) => ({
  async refresh() {
    const model = state(articles);
    await Promise.all([model.list.refetch(), model.detail.refetch()]);
  },
}));
