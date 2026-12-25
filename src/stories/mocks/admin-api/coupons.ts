import type { AdminCouponsAPI } from "@/services/admin/api/coupons";
import { couponRow, drop, put } from "../content";
import { findItem, list, mockApi } from "../runtime";
export const adminCoupons = {
  findAll: mockApi<AdminCouponsAPI["findAll"]>((db, filter, page) =>
    list(db.content.coupons.map(couponRow), filter, page),
  ),
  find: mockApi<AdminCouponsAPI["find"]>((db, id) =>
    findItem(db.content.coupons, id),
  ),
  save: mockApi<AdminCouponsAPI["save"]>((db, input) =>
    put(db.content.coupons, input),
  ),
  remove: mockApi<AdminCouponsAPI["remove"]>((db, id) =>
    drop(db.content.coupons, id),
  ),
} satisfies AdminCouponsAPI;
