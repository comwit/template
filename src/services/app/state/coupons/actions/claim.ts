import { action } from "@comwit/state";
import { mutate } from "@/lib/commerce-state";
import { sampleShop } from "@/lib/shop-mode";
import type { AppContext } from "@/lib/state";
import type { ClaimRequest } from "@/services/app/api/coupons";
import { events } from "../../events/model";
import { coupons as api } from "../../source";
import { user } from "../../user/model";
import { coupons } from "../model";
import type { CouponsActions } from "../types";
export const claimActions = action<CouponsActions, AppContext>(
  ({ state, context }) => {
    class ClaimActions {
      private model = state(coupons);
      async claim(request: ClaimRequest) {
        if (!sampleShop && !state(user).me.data) {
          context.router.push("/login");
          return false;
        }
        await mutate(
          this.model,
          async () => {
            await api.claim(request);
            // 이벤트 상세의 받기 단추도 받은 상태로 바뀐다.
            await Promise.all([this.refresh(), state(events).detail.refetch()]);
          },
          "쿠폰을 받았어요. 주문서에서 쓸 수 있어요.",
        );
        return this.model.error === null;
      }
      async refresh() {
        await Promise.all([
          this.model.offers.refetch(),
          this.model.mine.refetch(),
          this.model.choices.refetch(),
        ]);
      }
    }
    return new ClaimActions();
  },
);
