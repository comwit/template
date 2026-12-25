"use client";
import type { ReactNode } from "react";
import { Alert } from "@/lib/components/ui/alert";
import { Button } from "@/lib/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/lib/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/lib/components/ui/select";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import { commerceText } from "@/lib/ui-text";

/** 글 한 편을 쓰는 창. 저장과 닫기, 오류 자리가 같다. */
export function EditorDialog({
  open,
  title,
  description,
  busy,
  error,
  onSave,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  description: string;
  busy: boolean;
  error: string | null;
  onSave(): void;
  onClose(): void;
  children: ReactNode;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent
        glassVariant="frosted"
        className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl"
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">
            {description}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-6"
          onSubmit={(event) => {
            event.preventDefault();
            onSave();
          }}
        >
          {children}
          {error && <Alert tone="destructive">{error}</Alert>}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={busy}
            >
              {commerceText.close}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "저장 중…" : commerceText.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function PublishField({
  value,
  onChange,
}: {
  value: "draft" | "published";
  onChange(value: "draft" | "published"): void;
}) {
  return (
    <TextField label="상태">
      <Select
        value={value}
        onValueChange={(next) => onChange(next as "draft" | "published")}
      >
        <SelectTrigger className="w-full" aria-label="상태">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="draft">초안</SelectItem>
          <SelectItem value="published">공개</SelectItem>
        </SelectContent>
      </Select>
    </TextField>
  );
}

/** 제목, 한 줄 소개, 주소. 이벤트와 매거진이 같이 쓴다. */
export function HeadingFields({
  title,
  summary,
  slug,
  path,
  onChange,
}: {
  title: string;
  summary: string;
  slug: string;
  /** 손님 화면 주소의 앞부분. 예: /events/ */
  path: string;
  onChange(value: { title?: string; summary?: string; slug?: string }): void;
}) {
  return (
    <>
      <TextField label="제목" required>
        <Input
          value={title}
          maxLength={80}
          onChange={(event) => onChange({ title: event.target.value })}
          required
        />
      </TextField>
      <TextField label="한 줄 소개">
        <Input
          value={summary}
          maxLength={160}
          onChange={(event) => onChange({ summary: event.target.value })}
        />
      </TextField>
      <TextField
        label="주소"
        helperText={`${path}${slug || "주소"} 로 열립니다. 영문 소문자, 숫자, 하이픈만 씁니다.`}
        required
      >
        <Input
          value={slug}
          maxLength={120}
          onChange={(event) => onChange({ slug: event.target.value })}
          required
        />
      </TextField>
    </>
  );
}
