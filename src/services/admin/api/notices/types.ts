import type { ListFilter } from "@/lib/commerce";
import type { FaqInput, FaqRow, NoticeInput, NoticeRow } from "@/lib/content";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type { FaqInput, FaqRow, NoticeInput, NoticeRow } from "@/lib/content";
export interface AdminNoticesAPI {
  findAll(
    filter: ListFilter,
    pageable: PageRequest,
  ): Promise<Pageable<NoticeRow>>;
  find(id: string): Promise<NoticeInput>;
  save(input: NoticeInput): Promise<string>;
  remove(id: string): Promise<void>;
  findFaqs(
    filter: ListFilter,
    pageable: PageRequest,
  ): Promise<Pageable<FaqRow>>;
  saveFaq(input: FaqInput): Promise<string>;
  removeFaq(id: string): Promise<void>;
}
