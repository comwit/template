import { action } from "@comwit/state";
import type { ListFilter } from "@/lib/commerce";
import { mutate } from "@/lib/commerce-state";
import { freshCoupon, type CouponInput } from "@/lib/commerce";
import { popup } from "@/lib/popup";
import { adminCoupons } from "@/services/admin/api/coupons";
import { coupons } from "../model";
import type { CouponsActions } from "../types";
export const manageActions = action<CouponsActions>(({ state }) => {
  class ManageActions {
    private model = state(coupons);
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
      this.model.draft = freshCoupon();
      this.model.error = null;
      this.model.editorOpen = true;
    }
    async edit(id: string) {
      await mutate(this.model, async () => {
        this.model.draft = await adminCoupons.find(id);
        this.model.editorOpen = true;
      });
    }
    close() {
      if (!this.model.isSaving) this.model.editorOpen = false;
    }
    setDraft(draft: CouponInput) {
      this.model.draft = draft;
    }
    async save() {
      await mutate(
        this.model,
        async () => {
          await adminCoupons.save(this.model.draft);
          this.model.editorOpen = false;
          await this.refresh();
        },
        "쿠폰을 저장했습니다.",
      );
    }
    async remove(id: string) {
      if (
        !(await popup.confirm({
          title: "쿠폰을 지울까요?",
          description: "아무도 받지 않은 쿠폰만 지울 수 있습니다.",
          destructive: true,
        }))
      )
        return;
      await mutate(
        this.model,
        async () => {
          await adminCoupons.remove(id);
          await this.refresh();
        },
        "쿠폰을 지웠습니다.",
      );
    }
  }
  return new ManageActions();
});
