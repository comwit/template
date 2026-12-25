"use client";
export * from "./types";
import { create } from "@comwit/state";
import { claimActions } from "./actions/claim";
import { coupons } from "./model";
import type { CouponsActions, CouponsState } from "./types";
export const useCoupons = create<CouponsState, CouponsActions>(coupons, {
  actions: [claimActions],
});
