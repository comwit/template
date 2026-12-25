"use server";
import { createAction } from "@/lib/utils";
import { couponSchema } from "@/lib/commerce";
import { requireAdmin } from "@/server/auth";
import { commerceAction } from "@/server/commerce";
import { catalogRepository, couponRepository } from "@/server/repository";
import type { CouponInput } from "../types";
async function _save(input: CouponInput): Promise<string> {
  return commerceAction(async () => {
    const actor = await requireAdmin();
    const value = couponSchema.parse(input);
    await catalogRepository.ensureProducts(value.productIds);
    return couponRepository.save(value, actor.id);
  });
}
export const save = createAction(_save);
