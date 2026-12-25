"use server";
import { createAction } from "@/lib/utils";
import { blockProductIds, eventSchema } from "@/lib/content";
import { requireAdmin } from "@/server/auth";
import { commerceAction } from "@/server/commerce";
import { catalogRepository, eventRepository } from "@/server/repository";
import type { EventInput } from "../types";
async function _save(input: EventInput): Promise<string> {
  return commerceAction(async () => {
    const actor = await requireAdmin();
    const value = eventSchema.parse(input);
    await catalogRepository.ensureProducts(blockProductIds(value.body));
    return eventRepository.save(value, actor.id);
  });
}
export const save = createAction(_save);
