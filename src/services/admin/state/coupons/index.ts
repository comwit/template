"use client";
export * from "./types";
import { create } from "@comwit/state";
import { manageActions } from "./actions/manage";
import { coupons } from "./model";
import type { CouponsActions, CouponsState } from "./types";
export const useAdminCoupons = create<CouponsState, CouponsActions>(coupons, {
  actions: [manageActions],
});
