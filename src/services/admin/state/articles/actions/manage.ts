import { action } from "@comwit/state";
import type { ListFilter } from "@/lib/commerce";
import { mutate } from "@/lib/commerce-state";
import { freshArticle, type ArticleDraft } from "@/lib/content";
import { popup } from "@/lib/popup";
import { adminArticles } from "@/services/admin/api/articles";
import { articles } from "../model";
import type { ArticlesActions } from "../types";
export const manageActions = action<ArticlesActions>(({ state }) => {
  class ManageActions {
    private model = state(articles);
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
      this.model.draft = freshArticle();
      this.model.error = null;
      this.model.editorOpen = true;
    }
    async edit(id: string) {
      await mutate(this.model, async () => {
        this.model.draft = await adminArticles.find(id);
        this.model.editorOpen = true;
      });
    }
    close() {
      if (!this.model.isSaving) this.model.editorOpen = false;
    }
    setDraft(draft: ArticleDraft) {
      this.model.draft = draft;
    }
    async save() {
      await mutate(
        this.model,
        async () => {
          const { image, ...draft } = this.model.draft;
          if (!image) throw new Error("대표 사진을 올려주세요.");
          await adminArticles.save({ ...draft, image });
          this.model.editorOpen = false;
          await this.refresh();
        },
        "글을 저장했습니다.",
      );
    }
    async remove(id: string) {
      if (
        !(await popup.confirm({
          title: "글을 지울까요?",
          description: "손님 화면에서 바로 사라집니다.",
          destructive: true,
        }))
      )
        return;
      await mutate(
        this.model,
        async () => {
          await adminArticles.remove(id);
          await this.refresh();
        },
        "글을 지웠습니다.",
      );
    }
  }
  return new ManageActions();
});
