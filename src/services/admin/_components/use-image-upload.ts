"use client";
import {
  resizeImageVariants,
  uploadPresignedImage,
  type ImageAsset,
} from "@/lib/image";
import { useMedia } from "@/services/admin/state/media";

/** 사진을 줄여 올리고 저장할 수 있는 `ImageAsset` 을 돌려준다. 실패하면 null 이고 이유는 `error` 에 있다. */
export function useImageUpload() {
  const media = useMedia((s) => ({
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  async function upload(file: File): Promise<ImageAsset | null> {
    try {
      // 목록용 썸네일을 먼저 완료하고, 본 이미지를 완료할 때 그 id 를 넘겨 ImageAsset.thumb 로 묶는다.
      const { full, thumb } = await resizeImageVariants(file);
      const thumbTicket = await media.actions.prepare(thumb.blob.type);
      await uploadPresignedImage(thumbTicket, thumb.blob);
      await media.actions.complete(thumbTicket.id, thumb.width, thumb.height);
      const ticket = await media.actions.prepare(full.blob.type);
      await uploadPresignedImage(ticket, full.blob);
      return await media.actions.complete(
        ticket.id,
        full.width,
        full.height,
        thumbTicket.id,
      );
    } catch (error) {
      media.actions.fail(
        error instanceof Error
          ? error.message
          : "이미지 업로드에 실패했습니다.",
      );
      return null;
    }
  }
  return { busy: media.busy, error: media.error, upload };
}
