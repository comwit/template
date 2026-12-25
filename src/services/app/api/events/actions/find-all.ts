"use server";
import { createAction } from "@/lib/utils";
import { pageSchema } from "@/lib/commerce";
import { commerceAction, presentEvent } from "@/server/commerce";
import { eventRepository } from "@/server/repository";
import type { PageRequest, Pageable } from "@/server/repository/types";
import type { EventCard } from "../types";
async function _findAll(pageable: PageRequest): Promise<Pageable<EventCard>> {
  return commerceAction(async () => {
    const result = await eventRepository.findVisible(
      pageSchema.parse(pageable),
    );
    return { ...result, items: result.items.map(presentEvent) };
  });
}
export const findAll = createAction(_findAll);
