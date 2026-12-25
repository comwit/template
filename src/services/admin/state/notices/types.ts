import type { Query } from "@comwit/state";
import type { ListFilter } from "@/lib/commerce";
import type { FaqInput, FaqRow, NoticeInput, NoticeRow } from "@/lib/content";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type ListArgs = { filter: ListFilter; pageable: PageRequest };
export type NoticesState = {
  list: Query<Pageable<NoticeRow>, ListArgs>;
  filter: ListFilter;
  page: number;
  draft: NoticeInput;
  editorOpen: boolean;
  faqs: Query<Pageable<FaqRow>, ListArgs>;
  faqPage: number;
  /** 고치는 중인 질문. 닫혀 있으면 null. */
  faqDraft: FaqInput | null;
  isSaving: boolean;
  error: string | null;
};
export type NoticesActions = {
  setFilter(filter: Partial<ListFilter>): void;
  setPage(page: number): void;
  refresh(): Promise<void>;
  openNew(): void;
  edit(id: string): Promise<void>;
  close(): void;
  setDraft(draft: NoticeInput): void;
  save(): Promise<void>;
  remove(id: string): Promise<void>;
  setFaqPage(page: number): void;
  openFaq(faq: FaqInput | null): void;
  saveFaq(): Promise<void>;
  removeFaq(id: string): Promise<void>;
};
