"use server";
import { createAction } from "@/lib/utils";
import { entityId } from "@/lib/commerce";
import { requireAdmin } from "@/server/auth";
import { commerceAction } from "@/server/commerce";
import { eventRepository } from "@/server/repository";
async function _remove(id: string): Promise<void> {
  return commerceAction(async () => {
    const actor = await requireAdmin();
    await eventRepository.remove(entityId.parse(id), actor.id);
  });
}
export const remove = createAction(_remove);
