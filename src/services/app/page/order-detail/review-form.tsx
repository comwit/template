"use client";
import { useState } from "react";
import { Star, X } from "lucide-react";
import { FileButton } from "./file-button";
import { Button } from "@/lib/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/lib/components/ui/dialog";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import { Textarea } from "@/lib/components/ui/textarea";
import type { OrderReview, ReviewField, ReviewInput } from "@/lib/content";
import { reviewFields } from "@/lib/shop-info";
import { useReviews } from "@/services/app/state/reviews";

const fields: readonly ReviewField[] = reviewFields;

/** 산 상품 하나의 리뷰를 쓰거나 고친다. */
export function ReviewForm({
  name,
  review,
}: {
  name: string;
  review: OrderReview;
}) {
  const [open, setOpen] = useState(false);
  if (!review.writable) return null;
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        {review.mine ? "리뷰 고치기" : "리뷰 쓰기"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          aria-describedby={undefined}
          glassVariant="frosted"
          className="max-h-[90dvh] overflow-y-auto"
        >
          <DialogTitle>{name}</DialogTitle>
          <Fields review={review} onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}

function Fields({ review, onDone }: { review: OrderReview; onDone(): void }) {
  const [draft, setDraft] = useState<Omit<ReviewInput, "orderItemId">>(
    review.mine ?? { rating: 5, content: "", images: [], attributes: [] },
  );
  const reviews = useReviews((s) => ({
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const update = (change: Partial<typeof draft>) =>
    setDraft((old) => ({ ...old, ...change }));
  const valueOf = (name: string) =>
    draft.attributes.find((item) => item.name === name)?.value ?? "";
  const setAttribute = (name: string, value: string) =>
    update({
      attributes: [
        ...draft.attributes.filter((item) => item.name !== name),
        ...(value ? [{ name, value }] : []),
      ],
    });
  return (
    <form
      className="grid gap-5"
      onSubmit={async (event) => {
        event.preventDefault();
        const saved = await reviews.actions.write({
          ...draft,
          orderItemId: review.orderItemId,
        });
        if (saved) onDone();
      }}
    >
      <div role="group" aria-label="별점" className="shop-rate">
        {[1, 2, 3, 4, 5].map((rating) => (
          <Button
            key={rating}
            type="button"
            variant="plain"
            size="none"
            aria-label={`${rating}점`}
            aria-pressed={draft.rating === rating}
            onClick={() => update({ rating })}
          >
            <Star fill={rating <= draft.rating ? "currentColor" : "none"} />
          </Button>
        ))}
      </div>
      {fields.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {fields.map((field) =>
            field.options ? (
              <div
                key={field.name}
                role="group"
                aria-label={field.name}
                className="col-span-2 flex flex-wrap items-center gap-2"
              >
                <span className="text-body-sm">{field.name}</span>
                {field.options.map((option) => (
                  <Button
                    key={option}
                    type="button"
                    size="sm"
                    variant={
                      valueOf(field.name) === option ? "default" : "outline"
                    }
                    aria-pressed={valueOf(field.name) === option}
                    onClick={() =>
                      setAttribute(
                        field.name,
                        valueOf(field.name) === option ? "" : option,
                      )
                    }
                  >
                    {option}
                  </Button>
                ))}
              </div>
            ) : (
              <TextField
                key={field.name}
                label={`${field.name} (${field.unit})`}
              >
                <Input
                  type="number"
                  inputMode="numeric"
                  min={field.min}
                  max={field.max}
                  value={valueOf(field.name)}
                  onChange={(event) =>
                    setAttribute(field.name, event.target.value)
                  }
                />
              </TextField>
            ),
          )}
        </div>
      )}
      <TextField label="리뷰" required>
        <Textarea
          rows={5}
          minLength={5}
          maxLength={2000}
          placeholder="써 보니 어땠나요?"
          value={draft.content}
          onChange={(event) => update({ content: event.target.value })}
          required
        />
      </TextField>
      <div className="flex flex-wrap items-end gap-2">
        {draft.images.map((image, index) => (
          <span key={image.url} className="relative">
            <img
              src={image.thumb ?? image.url}
              width={image.width}
              height={image.height}
              alt={`올린 사진 ${index + 1}`}
              className="size-20 rounded-control object-cover"
            />
            <Button
              type="button"
              variant="plain"
              size="none"
              className="absolute top-1 right-1 size-6 rounded-full bg-black/60 text-white"
              aria-label={`사진 ${index + 1} 빼기`}
              onClick={() =>
                update({ images: draft.images.filter((_, i) => i !== index) })
              }
            >
              <X className="size-4" />
            </Button>
          </span>
        ))}
        {draft.images.length < 5 && (
          <FileButton
            busy={reviews.busy}
            onFile={async (file) => {
              const image = await reviews.actions.uploadPhoto(
                review.orderItemId,
                file,
              );
              if (image)
                setDraft((old) => ({ ...old, images: [...old.images, image] }));
            }}
          />
        )}
      </div>
      {reviews.error && <p role="alert">{reviews.error}</p>}
      <Button type="submit" disabled={reviews.busy}>
        {reviews.busy ? "올리는 중…" : "리뷰 남기기"}
      </Button>
    </form>
  );
}
