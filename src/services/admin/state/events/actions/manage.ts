import { action } from "@comwit/state";
import type { ListFilter } from "@/lib/commerce";
import { mutate } from "@/lib/commerce-state";
import { freshEvent, type EventDraft } from "@/lib/content";
import { popup } from "@/lib/popup";
import { adminEvents } from "@/services/admin/api/events";
import { events } from "../model";
import type { EventsActions } from "../types";
export const manageActions = action<EventsActions>(({ state }) => {
  class ManageActions {
    private model = state(events);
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
      this.model.draft = freshEvent();
      this.model.error = null;
      this.model.editorOpen = true;
    }
    async edit(id: string) {
      await mutate(this.model, async () => {
        this.model.draft = await adminEvents.find(id);
        this.model.editorOpen = true;
      });
    }
    close() {
      if (!this.model.isSaving) this.model.editorOpen = false;
    }
    setDraft(draft: EventDraft) {
      this.model.draft = draft;
    }
    async save() {
      await mutate(
        this.model,
        async () => {
          const { image, ...draft } = this.model.draft;
          if (!image) throw new Error("대표 사진을 올려주세요.");
          await adminEvents.save({ ...draft, image });
          this.model.editorOpen = false;
          await this.refresh();
        },
        "이벤트를 저장했습니다.",
      );
    }
    async remove(id: string) {
      if (
        !(await popup.confirm({
          title: "이벤트를 지울까요?",
          description: "손님 화면에서 바로 사라집니다.",
          destructive: true,
        }))
      )
        return;
      await mutate(
        this.model,
        async () => {
          await adminEvents.remove(id);
          await this.refresh();
        },
        "이벤트를 지웠습니다.",
      );
    }
  }
  return new ManageActions();
});
