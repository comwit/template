"use client";
import { Button } from "@/lib/components/ui/button";
import { Alert } from "@/lib/components/ui/alert";
import { useMedia } from "@/services/admin/state/media";
import { useAdminCatalog } from "@/services/admin/state/catalog";
import { ImageField } from "@/services/admin/_components";
export function ProductImages() {
  const error = useMedia((s) => s.error);
  const catalog = useAdminCatalog((s) => ({
    images: s.draft.images,
    actions: s.actions,
  }));
  return (
    <section className="space-y-3">
      <ImageField
        label="상품 이미지"
        helperText="업로드 시 자동으로 축소됩니다. 최대 10장입니다."
        disabled={catalog.images.length >= 10}
        onImage={catalog.actions.addImage}
      />
      {error ? <Alert tone="destructive">{error}</Alert> : null}
      <div className="flex flex-wrap gap-3">
        {catalog.images.map((image, index) => (
          <div key={image.url} className="space-y-1">
            <img
              src={image.thumb ?? image.url}
              width={image.width}
              height={image.height}
              className="size-24 rounded-control object-cover"
              alt={`상품 이미지 ${index + 1}`}
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => catalog.actions.removeImage(index)}
            >
              제거
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
}
