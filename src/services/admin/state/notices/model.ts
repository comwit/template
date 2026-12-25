import { keepPreviousData, model, query } from "@comwit/state";
import { emptyPage } from "@/lib/commerce";
import { freshNotice, type FaqRow, type NoticeRow } from "@/lib/content";
import { adminNotices } from "@/services/admin/api/notices";
import type { Pageable } from "@/server/repository/types";
import type { ListArgs, NoticesState } from "./types";
export const notices = model<NoticesState>({
  list: query<Pageable<NoticeRow>, ListArgs>({
    initialData: emptyPage<NoticeRow>(),
    queryFn: ({ filter, pageable }) => adminNotices.findAll(filter, pageable),
    placeholderData: keepPreviousData,
  }),
  filter: { search: "", status: "" },
  page: 1,
  draft: freshNotice(),
  editorOpen: false,
  faqs: query<Pageable<FaqRow>, ListArgs>({
    initialData: emptyPage<FaqRow>(),
    queryFn: ({ filter, pageable }) => adminNotices.findFaqs(filter, pageable),
    placeholderData: keepPreviousData,
  }),
  faqPage: 1,
  faqDraft: null,
  isSaving: false,
  error: null,
});
