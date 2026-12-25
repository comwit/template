"use server";
import { createAction } from "@/lib/utils";
import { pageSchema } from "@/lib/commerce";
import { commerceAction, presentNotice } from "@/server/commerce";
import { noticeRepository } from "@/server/repository";
import type { PageRequest, Pageable } from "@/server/repository/types";
import type { NoticeCard } from "../types";
async function _findAll(pageable: PageRequest): Promise<Pageable<NoticeCard>> {
  return commerceAction(async () => {
    const result = await noticeRepository.findAll(
      { search: "", status: "" },
      pageSchema.parse(pageable),
      true,
    );
    return { ...result, items: result.items.map(presentNotice) };
  });
}
export const findAll = createAction(_findAll);
