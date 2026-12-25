import { resolveActions } from "@/lib/utils";
import { find } from "./actions/find";
import { findAll } from "./actions/find-all";
import { remove } from "./actions/remove";
import { save } from "./actions/save";
export * from "./types";
export const adminArticles = resolveActions({ find, findAll, remove, save });
