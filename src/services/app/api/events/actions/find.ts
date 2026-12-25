"use server";
import { createAction } from "@/lib/utils";
import { currentCustomer } from "@/server/auth";
import {
  commerceAction,
  presentBody,
  presentCoupon,
  presentEvent,
} from "@/server/commerce";
import { couponRepository, eventRepository } from "@/server/repository";
import type { EventView } from "../types";
async function _find(slug: string): Promise<EventView | null> {
  return commerceAction(async () => {
    const row = await eventRepository.findVisibleBySlug(slug);
    if (!row) return null;
    const event = presentEvent(row);
    // 끝난 이벤트에서는 쿠폰을 나눠 주지 않는다.
    const [offer] =
      row.couponId && event.phase === "open"
        ? await couponRepository.findOffers(
            (await currentCustomer())?.id,
            row.couponId,
          )
        : [];
    return {
      ...event,
      body: await presentBody(row.body),
      coupon: offer ? presentCoupon(offer) : null,
    };
  });
}
export const find = createAction(_find);
