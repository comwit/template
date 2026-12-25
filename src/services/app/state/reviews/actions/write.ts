import { action } from "@comwit/state";
import { mutate } from "@/lib/commerce-state";
import type { ReviewInput } from "@/lib/content";
import {
  resizeImageVariants,
  uploadPresignedImage,
  type ImageAsset,
} from "@/lib/image";
import { reviews as api } from "../../source";
import { reviews } from "../model";
import type { ReviewsActions } from "../types";
export const writeActions = action<ReviewsActions>(({ state }) => {
  class WriteActions {
    private model = state(reviews);
    async write(input: ReviewInput) {
      await mutate(
        this.model,
        async () => {
          await api.write(input);
          await Promise.all([
            this.model.order.refetch(),
            this.model.list.refetch(),
            this.model.summary.refetch(),
          ]);
        },
        "리뷰를 남겼어요. 고맙습니다.",
      );
      return this.model.error === null;
    }
    async uploadPhoto(orderItemId: string, file: File) {
      let image: ImageAsset | null = null;
      await mutate(this.model, async () => {
        const { full, thumb } = await resizeImageVariants(file);
        const thumbTicket = await api.preparePhoto(
          orderItemId,
          thumb.blob.type,
        );
        await uploadPresignedImage(thumbTicket, thumb.blob);
        await api.completePhoto(thumbTicket.id, thumb.width, thumb.height);
        const ticket = await api.preparePhoto(orderItemId, full.blob.type);
        await uploadPresignedImage(ticket, full.blob);
        image = await api.completePhoto(
          ticket.id,
          full.width,
          full.height,
          thumbTicket.id,
        );
      });
      return image;
    }
  }
  return new WriteActions();
});
