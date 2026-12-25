"use server";
import { createAction } from "@/lib/utils";
import { entityId } from "@/lib/commerce";
import { requireAdmin } from "@/server/auth";
import { commerceAction, presentCouponInput } from "@/server/commerce";
import { couponRepository } from "@/server/repository";
import type { CouponInput } from "../types";
async function _find(id: string): Promise<CouponInput> {
  return commerceAction(async () => {
    await requireAdmin();
    return presentCouponInput(
      await couponRepository.findById(entityId.parse(id)),
    );
  });
}
export const find = createAction(_find);
