"use server";
import { createAction } from "@/lib/utils";
import { listFilterSchema, pageSchema, type ListFilter } from "@/lib/commerce";
import { requireAdmin } from "@/server/auth";
import { commerceAction, presentNoticeRow } from "@/server/commerce";
import { noticeRepository } from "@/server/repository";
import type { PageRequest, Pageable } from "@/server/repository/types";
import type { NoticeRow } from "../types";
async function _findAll(
  filter: ListFilter,
  pageable: PageRequest,
): Promise<Pageable<NoticeRow>> {
  return commerceAction(async () => {
    await requireAdmin();
    const result = await noticeRepository.findAll(
      listFilterSchema.parse(filter),
      pageSchema.parse(pageable),
    );
    return { ...result, items: result.items.map(presentNoticeRow) };
  });
}
export const findAll = createAction(_findAll);
