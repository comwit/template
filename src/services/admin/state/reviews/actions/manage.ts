import { action } from "@comwit/state";
import type { ListFilter } from "@/lib/commerce";
import { mutate } from "@/lib/commerce-state";
import { adminReviews, type ReviewChange } from "@/services/admin/api/reviews";
import { reviews } from "../model";
import type { ReviewsActions } from "../types";
export const manageActions = action<ReviewsActions>(({ state }) => {
  class ManageActions {
    private model = state(reviews);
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
    async manage(id: string, change: ReviewChange) {
      await mutate(
        this.model,
        async () => {
          await adminReviews.manage(id, change);
          await this.refresh();
        },
        "리뷰를 바꿨습니다.",
      );
      return this.model.error === null;
    }
  }
  return new ManageActions();
});
