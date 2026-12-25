import type { ListFilter } from "@/lib/commerce";
import type { CouponInput, CouponRow } from "@/lib/commerce";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type { CouponInput, CouponRow } from "@/lib/commerce";
export interface AdminCouponsAPI {
  findAll(
    filter: ListFilter,
    pageable: PageRequest,
  ): Promise<Pageable<CouponRow>>;
  find(id: string): Promise<CouponInput>;
  save(input: CouponInput): Promise<string>;
  remove(id: string): Promise<void>;
}
