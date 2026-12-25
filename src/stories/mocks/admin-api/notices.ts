import type { AdminNoticesAPI } from "@/services/admin/api/notices";
import { drop, faqRow, noticeRow, put } from "../content";
import { findItem, list, mockApi } from "../runtime";
export const adminNotices = {
  findAll: mockApi<AdminNoticesAPI["findAll"]>((db, filter, page) =>
    list(db.content.notices.map(noticeRow), filter, page),
  ),
  find: mockApi<AdminNoticesAPI["find"]>((db, id) =>
    findItem(db.content.notices, id),
  ),
  save: mockApi<AdminNoticesAPI["save"]>((db, input) =>
    put(db.content.notices, input),
  ),
  remove: mockApi<AdminNoticesAPI["remove"]>((db, id) =>
    drop(db.content.notices, id),
  ),
  findFaqs: mockApi<AdminNoticesAPI["findFaqs"]>((db, filter, page) =>
    list(db.content.faqs.map(faqRow), filter, page),
  ),
  saveFaq: mockApi<AdminNoticesAPI["saveFaq"]>((db, input) =>
    put(db.content.faqs, input),
  ),
  removeFaq: mockApi<AdminNoticesAPI["removeFaq"]>((db, id) =>
    drop(db.content.faqs, id),
  ),
} satisfies AdminNoticesAPI;
