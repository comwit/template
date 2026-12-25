import { action } from "@comwit/state";
import { adminRefunds as api } from "@/services/admin/api/refunds";
import { mutate, newRequestKey } from "@/lib/course-state";
import type { ListFilter } from "@/lib/course";
import type { DomainActions, DecisionTarget } from "../types";
import { domain } from "../model";
export const manageActions = action<DomainActions>(({ state }) => {
  class ManageActions {
    private model = state(domain);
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
    select(target: DecisionTarget | null) {
      if (this.model.isSaving) return;
      this.model.selected = target;
      this.model.error = null;
    }
    /** 승인은 서버에서 토스 환불까지 수행하므로 requestKey 를 성공 전까지 유지한다. */
    async decide(note: string, amount?: number): Promise<void> {
      const target = this.model.selected;
      if (!target) return;
      const request = {
        requestId: target.id,
        approve: target.approve,
        note: note.trim(),
        amount: target.approve ? (amount ?? null) : null,
      };
      await mutate(
        this.model,
        async () => {
          const old = this.model.pendingDecision;
          if (
            !old ||
            JSON.stringify({ ...old, requestKey: undefined }) !==
              JSON.stringify(request)
          )
            this.model.pendingDecision = {
              ...request,
              requestKey: newRequestKey(),
            };
          try {
            await api.decide(this.model.pendingDecision!);
          } catch (error) {
            // 그 사이 레슨을 더 들어 계산이 바뀌었을 수 있으니 새 금액을 보여 준다.
            await this.refresh();
            throw error;
          }
          this.model.pendingDecision = null;
          this.model.selected = null;
          await this.refresh();
        },
        target.approve
          ? "환불했습니다."
          : "환불 신청을 거절했습니다.",
      );
    }
  }
  return new ManageActions();
});
