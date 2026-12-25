"use client";
export * from "./types";
import { create } from "@comwit/state";
import { manageActions } from "./actions/manage";
import { notices } from "./model";
import type { NoticesActions, NoticesState } from "./types";
export const useAdminNotices = create<NoticesState, NoticesActions>(notices, {
  actions: [manageActions],
});
