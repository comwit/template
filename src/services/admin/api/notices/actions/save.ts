"use server";
import { createAction } from "@/lib/utils";
import { noticeSchema } from "@/lib/content";
import { requireAdmin } from "@/server/auth";
import { commerceAction } from "@/server/commerce";
import { noticeRepository } from "@/server/repository";
import type { NoticeInput } from "../types";
async function _save(input: NoticeInput): Promise<string> {
  return commerceAction(async () => {
    const actor = await requireAdmin();
    return noticeRepository.save(noticeSchema.parse(input), actor.id);
  });
}
export const save = createAction(_save);
