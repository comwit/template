import { model, query } from "@comwit/state";
import { coupons as api } from "../source";
import type {
  CouponChoice,
  CouponClaimView,
  CouponsState,
  CouponView,
} from "./types";
export const coupons = model<CouponsState>({
  offers: query<CouponView[]>({
    initialData: [],
    queryFn: () => api.offers(),
  }),
  mine: query<CouponClaimView[]>({
    initialData: [],
    queryFn: () => api.mine(),
  }),
  choices: query<CouponChoice[], string>({
    initialData: [],
    queryFn: () => api.choices(),
  }),
  isSaving: false,
  error: null,
});
