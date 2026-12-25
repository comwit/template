import { resolveActions } from "@/lib/utils";
import { faqs } from "./actions/faqs";
import { find } from "./actions/find";
import { findAll } from "./actions/find-all";
export * from "./types";
export const notices = resolveActions({ faqs, find, findAll });
