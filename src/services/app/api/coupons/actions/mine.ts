"use server";
import { createAction } from "@/lib/utils";
import { requireCustomer } from "@/server/auth";
import { commerceAction, presentClaim } from "@/server/commerce";
import { couponRepository } from "@/server/repository";
import type { CouponClaimView } from "../types";
async function _mine(): Promise<CouponClaimView[]> {
  return commerceAction(async () =>
    (await couponRepository.findClaims((await requireCustomer()).id)).map(
      presentClaim,
    ),
  );
}
export const mine = createAction(_mine);
