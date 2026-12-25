"use client";
export * from "./types";
import { create } from "@comwit/state";
import { manageActions } from "./actions/manage";
import { events } from "./model";
import type { EventsActions, EventsState } from "./types";
export const useAdminEvents = create<EventsState, EventsActions>(events, {
  actions: [manageActions],
});
