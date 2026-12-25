import { resolveActions } from "@/lib/utils";
import { completePhoto } from "./actions/complete-photo";
import { findAll } from "./actions/find-all";
import { forOrder } from "./actions/for-order";
import { preparePhoto } from "./actions/prepare-photo";
import { summary } from "./actions/summary";
import { write } from "./actions/write";
export * from "./types";
export const reviews = resolveActions({
  completePhoto,
  findAll,
  forOrder,
  preparePhoto,
  summary,
  write,
});
