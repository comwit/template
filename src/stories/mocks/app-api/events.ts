import { eventCard, viewBlocks } from "@/lib/content";
import type { EventsAPI } from "@/services/app/api/events";
import { couponView, openCoupons, productMap, visibleEvents } from "../content";
import { list, mockApi } from "../runtime";
const everything = { search: "", status: "" };
export const events = {
  findAll: mockApi<EventsAPI["findAll"]>((db, page) =>
    list(visibleEvents(db).map(eventCard), everything, page),
  ),
  find: mockApi<EventsAPI["find"]>((db, slug) => {
    const event = visibleEvents(db).find((item) => item.slug === slug);
    if (!event) return null;
    const coupon = openCoupons(db).find((item) => item.id === event.couponId);
    return {
      ...eventCard(event),
      body: viewBlocks(event.body, productMap(db)),
      coupon: coupon ? couponView(db, coupon) : null,
    };
  }),
} satisfies EventsAPI;
