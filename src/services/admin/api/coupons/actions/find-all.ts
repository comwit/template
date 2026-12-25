"use server";
import { createAction } from "@/lib/utils";
import { listFilterSchema, pageSchema, type ListFilter } from "@/lib/commerce";
import { requireAdmin } from "@/server/auth";
import { commerceAction, presentCouponRow } from "@/server/commerce";
import { couponRepository } from "@/server/repository";
import type { PageRequest, Pageable } from "@/server/repository/types";
import type { CouponRow } from "../types";
async function _findAll(
  filter: ListFilter,
  pageable: PageRequest,
): Promise<Pageable<CouponRow>> {
  return commerceAction(async () => {
    await requireAdmin();
    const result = await couponRepository.findAll(
      listFilterSchema.parse(filter),
      pageSchema.parse(pageable),
    );
    return { ...result, items: result.items.map(presentCouponRow) };
  });
}
export const findAll = createAction(_findAll);
