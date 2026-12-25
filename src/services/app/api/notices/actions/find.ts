"use server";
import { createAction } from "@/lib/utils";
import { entityId } from "@/lib/commerce";
import { commerceAction, presentNotice } from "@/server/commerce";
import { noticeRepository } from "@/server/repository";
import type { NoticeView } from "../types";
async function _find(id: string): Promise<NoticeView | null> {
  return commerceAction(async () => {
    if (!entityId.safeParse(id).success) return null;
    const row = await noticeRepository.findVisibleById(id);
    return row ? { ...presentNotice(row), content: row.content } : null;
  });
}
export const find = createAction(_find);
