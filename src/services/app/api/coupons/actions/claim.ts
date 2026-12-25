"use server";
import { createAction } from "@/lib/utils";
import { couponCode, entityId } from "@/lib/commerce";
import { requireCustomer } from "@/server/auth";
import { commerceAction } from "@/server/commerce";
import { couponRepository } from "@/server/repository";
import type { ClaimRequest } from "../types";
async function _claim(request: ClaimRequest): Promise<void> {
  return commerceAction(async () => {
    const customer = await requireCustomer();
    await couponRepository.claim(
      "code" in request
        ? { code: couponCode.parse(request.code) }
        : { couponId: entityId.parse(request.couponId) },
      customer.id,
    );
  });
}
export const claim = createAction(_claim);
