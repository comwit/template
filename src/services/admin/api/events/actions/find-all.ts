"use server";
import { createAction } from "@/lib/utils";
import { listFilterSchema, pageSchema, type ListFilter } from "@/lib/commerce";
import { requireAdmin } from "@/server/auth";
import { commerceAction, presentEventRow } from "@/server/commerce";
import { eventRepository } from "@/server/repository";
import type { PageRequest, Pageable } from "@/server/repository/types";
import type { EventRow } from "../types";
async function _findAll(
  filter: ListFilter,
  pageable: PageRequest,
): Promise<Pageable<EventRow>> {
  return commerceAction(async () => {
    await requireAdmin();
    const result = await eventRepository.findAll(
      listFilterSchema.parse(filter),
      pageSchema.parse(pageable),
    );
    return { ...result, items: result.items.map(presentEventRow) };
  });
}
export const findAll = createAction(_findAll);
