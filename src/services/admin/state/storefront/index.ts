"use client";
export * from "./types";
import { create } from "@comwit/state";
import { domain } from "./model";
import { manageActions } from "./actions/manage";
export const useStorefront = create(domain, { actions: [manageActions] });
