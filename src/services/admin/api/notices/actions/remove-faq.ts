"use server";
import { createAction } from "@/lib/utils";
import { entityId } from "@/lib/commerce";
import { requireAdmin } from "@/server/auth";
import { commerceAction } from "@/server/commerce";
import { faqRepository } from "@/server/repository";
async function _removeFaq(id: string): Promise<void> {
  return commerceAction(async () => {
    const actor = await requireAdmin();
    await faqRepository.remove(entityId.parse(id), actor.id);
  });
}
export const removeFaq = createAction(_removeFaq);
