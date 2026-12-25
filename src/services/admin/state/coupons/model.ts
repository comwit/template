import { keepPreviousData, model, query } from "@comwit/state";
import { emptyPage } from "@/lib/commerce";
import { freshCoupon, type CouponRow } from "@/lib/commerce";
import { adminCoupons } from "@/services/admin/api/coupons";
import type { Pageable } from "@/server/repository/types";
import type { ListArgs, CouponsState } from "./types";
export const coupons = model<CouponsState>({
  list: query<Pageable<CouponRow>, ListArgs>({
    initialData: emptyPage<CouponRow>(),
    queryFn: ({ filter, pageable }) => adminCoupons.findAll(filter, pageable),
    placeholderData: keepPreviousData,
  }),
  filter: { search: "", status: "" },
  page: 1,
  draft: freshCoupon(),
  editorOpen: false,
  isSaving: false,
  error: null,
});
