import { resolveActions } from "@/lib/utils";
import { find } from "./actions/find";
import { findAll } from "./actions/find-all";
export * from "./types";
export const articles = resolveActions({ find, findAll });
