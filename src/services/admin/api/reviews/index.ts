import { resolveActions } from "@/lib/utils";
import { findAll } from "./actions/find-all";
import { manage } from "./actions/manage";
export * from "./types";
export const adminReviews = resolveActions({ findAll, manage });
