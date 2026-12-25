import { action } from "@comwit/state";
import { notices } from "../model";
import type { NoticesActions } from "../types";
export const manageActions = action<NoticesActions>(({ state }) => ({
  async refresh() {
    const model = state(notices);
    await Promise.all([model.list.refetch(), model.detail.refetch()]);
  },
}));
