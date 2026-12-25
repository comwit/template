"use server";
import { createAction } from "@/lib/utils";
import { entityId } from "@/lib/commerce";
import { requireAdmin } from "@/server/auth";
import { commerceAction, presentNoticeInput } from "@/server/commerce";
import { noticeRepository } from "@/server/repository";
import type { NoticeInput } from "../types";
async function _find(id: string): Promise<NoticeInput> {
  return commerceAction(async () => {
    await requireAdmin();
    return presentNoticeInput(
      await noticeRepository.findById(entityId.parse(id)),
    );
  });
}
export const find = createAction(_find);
