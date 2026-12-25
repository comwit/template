import { action } from "@comwit/state";
import type { ListFilter } from "@/lib/commerce";
import { mutate } from "@/lib/commerce-state";
import { freshNotice, type FaqInput, type NoticeInput } from "@/lib/content";
import { popup } from "@/lib/popup";
import { adminNotices } from "@/services/admin/api/notices";
import { notices } from "../model";
import type { NoticesActions } from "../types";
export const manageActions = action<NoticesActions>(({ state }) => {
  class ManageActions {
    private model = state(notices);
    setFilter(filter: Partial<ListFilter>) {
      this.model.filter = { ...this.model.filter, ...filter };
      this.model.page = 1;
    }
    setPage(page: number) {
      this.model.page = page;
    }
    async refresh() {
      await this.model.list.refetch();
    }
    openNew() {
      this.model.draft = freshNotice();
      this.model.error = null;
      this.model.editorOpen = true;
    }
    async edit(id: string) {
      await mutate(this.model, async () => {
        this.model.draft = await adminNotices.find(id);
        this.model.editorOpen = true;
      });
    }
    close() {
      if (!this.model.isSaving) this.model.editorOpen = false;
    }
    setDraft(draft: NoticeInput) {
      this.model.draft = draft;
    }
    async save() {
      await mutate(
        this.model,
        async () => {
          await adminNotices.save(this.model.draft);
          this.model.editorOpen = false;
          await this.refresh();
        },
        "공지를 저장했습니다.",
      );
    }
    async remove(id: string) {
      if (
        !(await popup.confirm({
          title: "공지를 지울까요?",
          description: "손님 화면에서 바로 사라집니다.",
          destructive: true,
        }))
      )
        return;
      await mutate(
        this.model,
        async () => {
          await adminNotices.remove(id);
          await this.refresh();
        },
        "공지를 지웠습니다.",
      );
    }
    setFaqPage(page: number) {
      this.model.faqPage = page;
    }
    openFaq(faq: FaqInput | null) {
      this.model.error = null;
      this.model.faqDraft = faq;
    }
    async saveFaq() {
      await mutate(
        this.model,
        async () => {
          if (!this.model.faqDraft) return;
          await adminNotices.saveFaq(this.model.faqDraft);
          this.model.faqDraft = null;
          await this.model.faqs.refetch();
        },
        "질문을 저장했습니다.",
      );
    }
    async removeFaq(id: string) {
      if (
        !(await popup.confirm({
          title: "질문을 지울까요?",
          description: "손님 화면에서 바로 사라집니다.",
          destructive: true,
        }))
      )
        return;
      await mutate(
        this.model,
        async () => {
          await adminNotices.removeFaq(id);
          await this.model.faqs.refetch();
        },
        "질문을 지웠습니다.",
      );
    }
  }
  return new ManageActions();
});
