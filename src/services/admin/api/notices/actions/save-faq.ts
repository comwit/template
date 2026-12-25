"use server";
import { createAction } from "@/lib/utils";
import { faqSchema } from "@/lib/content";
import { requireAdmin } from "@/server/auth";
import { commerceAction } from "@/server/commerce";
import { faqRepository } from "@/server/repository";
import type { FaqInput } from "../types";
async function _saveFaq(input: FaqInput): Promise<string> {
  return commerceAction(async () => {
    const actor = await requireAdmin();
    return faqRepository.save(faqSchema.parse(input), actor.id);
  });
}
export const saveFaq = createAction(_saveFaq);
