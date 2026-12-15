import { toast } from "@/lib/components/ui/toast";
import { action } from "@comwit/state";
import { adminStorefront } from "@/services/admin/api/storefront";
import { domain } from "../model";
import type { DomainActions } from "../types";
export const manageActions = action<DomainActions>(({ state }) => ({
  async refresh() {
    await state(domain).data.refetch();
  },
  async save(input) {
    const model = state(domain);
    model.isSaving = true;
    model.error = null;
    try {
      await adminStorefront.save(input);
      await model.data.refetch();
      toast.success("홈 콘텐츠를 저장했습니다.");
    } catch (error) {
      model.error =
        error instanceof Error ? error.message : "저장하지 못했습니다.";
    } finally {
      model.isSaving = false;
    }
  },
}));
