import type { Query } from "@comwit/state";
import type { ListFilter } from "@/lib/commerce";
import type { CouponInput, CouponRow } from "@/lib/commerce";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type ListArgs = { filter: ListFilter; pageable: PageRequest };
export type CouponsState = {
  list: Query<Pageable<CouponRow>, ListArgs>;
  filter: ListFilter;
  page: number;
  draft: CouponInput;
  editorOpen: boolean;
  isSaving: boolean;
  error: string | null;
};
export type CouponsActions = {
  setFilter(filter: Partial<ListFilter>): void;
  setPage(page: number): void;
  refresh(): Promise<void>;
  openNew(): void;
  edit(id: string): Promise<void>;
  close(): void;
  setDraft(draft: CouponInput): void;
  save(): Promise<void>;
  remove(id: string): Promise<void>;
};
