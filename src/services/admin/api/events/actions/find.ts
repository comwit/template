"use server";
import { createAction } from "@/lib/utils";
import { entityId } from "@/lib/commerce";
import { requireAdmin } from "@/server/auth";
import { commerceAction, presentEventInput } from "@/server/commerce";
import { eventRepository } from "@/server/repository";
import type { EventInput } from "../types";
async function _find(id: string): Promise<EventInput> {
  return commerceAction(async () => {
    await requireAdmin();
    return presentEventInput(
      await eventRepository.findById(entityId.parse(id)),
    );
  });
}
export const find = createAction(_find);
