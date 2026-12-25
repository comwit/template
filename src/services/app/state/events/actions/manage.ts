import { action } from "@comwit/state";
import { events } from "../model";
import type { EventsActions } from "../types";
export const manageActions = action<EventsActions>(({ state }) => ({
  async refresh() {
    const model = state(events);
    await Promise.all([model.list.refetch(), model.detail.refetch()]);
  },
}));
