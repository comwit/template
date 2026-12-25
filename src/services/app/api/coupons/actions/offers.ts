"use server";
import { createAction } from "@/lib/utils";
import { currentCustomer } from "@/server/auth";
import { commerceAction, presentCoupon } from "@/server/commerce";
import { couponRepository } from "@/server/repository";
import type { CouponView } from "../types";
async function _offers(): Promise<CouponView[]> {
  return commerceAction(async () =>
    (await couponRepository.findOffers((await currentCustomer())?.id)).map(
      presentCoupon,
    ),
  );
}
export const offers = createAction(_offers);
