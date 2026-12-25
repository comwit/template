"use server";
import { createAction } from "@/lib/utils";
import { listFilterSchema, pageSchema, type ListFilter } from "@/lib/commerce";
import { requireAdmin } from "@/server/auth";
import { commerceAction, presentFaqRow } from "@/server/commerce";
import { faqRepository } from "@/server/repository";
import type { PageRequest, Pageable } from "@/server/repository/types";
import type { FaqRow } from "../types";
async function _findFaqs(
  filter: ListFilter,
  pageable: PageRequest,
): Promise<Pageable<FaqRow>> {
  return commerceAction(async () => {
    await requireAdmin();
    const result = await faqRepository.findAll(
      listFilterSchema.parse(filter),
      pageSchema.parse(pageable),
    );
    return { ...result, items: result.items.map(presentFaqRow) };
  });
}
export const findFaqs = createAction(_findFaqs);
