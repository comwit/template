import { noticeCard } from "@/lib/content";
import type { NoticesAPI } from "@/services/app/api/notices";
import { visibleNotices } from "../content";
import { list, mockApi } from "../runtime";
export const notices = {
  findAll: mockApi<NoticesAPI["findAll"]>((db, page) =>
    list(visibleNotices(db).map(noticeCard), { search: "", status: "" }, page),
  ),
  find: mockApi<NoticesAPI["find"]>((db, id) => {
    const notice = visibleNotices(db).find((item) => item.id === id);
    return notice ? { ...noticeCard(notice), content: notice.content } : null;
  }),
  faqs: mockApi<NoticesAPI["faqs"]>((db) =>
    db.content.faqs
      .filter((faq) => faq.status === "published")
      .map(({ id, question, answer }) => ({ id, question, answer })),
  ),
} satisfies NoticesAPI;
