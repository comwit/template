import { resolveActions } from "@/lib/utils";
import { find } from "./actions/find";
import { findAll } from "./actions/find-all";
import { findFaqs } from "./actions/find-faqs";
import { remove } from "./actions/remove";
import { removeFaq } from "./actions/remove-faq";
import { save } from "./actions/save";
import { saveFaq } from "./actions/save-faq";
export * from "./types";
export const adminNotices = resolveActions({
  find,
  findAll,
  findFaqs,
  remove,
  removeFaq,
  save,
  saveFaq,
});
