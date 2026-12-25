"use client";
import { useState } from "react";
import { TextField } from "@/lib/components/ui/text-field";
import { Textarea } from "@/lib/components/ui/textarea";
import type { ReviewRow } from "@/lib/content";
import { EditorDialog } from "@/services/admin/_components/content";

export function ReplyDialog({
  review,
  busy,
  error,
  onSave,
  onClose,
}: {
  review: ReviewRow;
  busy: boolean;
  error: string | null;
  onSave(reply: string): void;
  onClose(): void;
}) {
  const [reply, setReply] = useState(review.reply ?? "");
  return (
    <EditorDialog
      open
      title="리뷰 답글"
      description="손님 화면에 함께 나오는 답글입니다."
      busy={busy}
      error={error}
      onSave={() => onSave(reply)}
      onClose={onClose}
    >
      <div className="space-y-1 rounded-control bg-secondary p-3">
        <p className="text-caption text-muted-foreground">
          {review.productName} · {review.author} · {review.rating}점
        </p>
        <p className="text-body-sm whitespace-pre-wrap">{review.content}</p>
        <p className="text-caption text-muted-foreground">
          {review.attributes
            .map(({ name, value }) => `${name} ${value}`)
            .join(" · ")}
        </p>
      </div>
      <TextField label="답글" helperText="비우고 저장하면 답글을 지웁니다.">
        <Textarea
          rows={4}
          maxLength={2000}
          value={reply}
          onChange={(event) => setReply(event.target.value)}
        />
      </TextField>
    </EditorDialog>
  );
}
