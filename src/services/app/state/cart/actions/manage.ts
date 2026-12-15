import { action } from "@comwit/state";
import { cart as api } from "@/services/app/api/cart";
import { mutate } from "@/lib/commerce-state";
import { cart } from "../model";
import type { CartActions } from "../types";
export const manageActions = action<CartActions>(({ state }) => {
  class CartActions {
    private model = state(cart);
    async add(skuId: string, quantity: number) {
      if (this.model.isSaving) return false;
      this.model.isSaving = true;
      this.model.error = null;
      try {
        const current = await api.find();
        const previous =
          current.items.find((item) => item.skuId === skuId)?.quantity ?? 0;
        await api.setQuantity(skuId, previous + quantity);
        await this.refresh();
        return true;
      } catch (error) {
        this.model.error =
          error instanceof Error ? error.message : "담지 못했습니다.";
        return false;
      } finally {
        this.model.isSaving = false;
      }
    }
    async refresh() {
      await this.model.cart.refetch();
    }
    async setQuantity(skuId: string, quantity: number) {
      await mutate(this.model, async () => {
        await api.setQuantity(skuId, quantity);
        await this.refresh();
      });
    }
  }
  return new CartActions();
});
