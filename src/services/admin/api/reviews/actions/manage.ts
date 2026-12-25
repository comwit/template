"use server";
import { z } from "zod";
import { createAction } from "@/lib/utils";
import { entityId } from "@/lib/commerce";
import { requireAdmin } from "@/server/auth";
import { commerceAction } from "@/server/commerce";
import { reviewRepository } from "@/server/repository";
import type { ReviewChange } from "../types";
const change = z.object({
  status: z.enum(["visible", "hidden"]).optional(),
  featured: z.boolean().optional(),
  reply: z.string().trim().max(2000).optional(),
});
async function _manage(id: string, input: ReviewChange): Promise<void> {
  return commerceAction(async () => {
    const actor = await requireAdmin();
    await reviewRepository.manage(
      entityId.parse(id),
      change.parse(input),
      actor.id,
    );
  });
}
export const manage = createAction(_manage);
