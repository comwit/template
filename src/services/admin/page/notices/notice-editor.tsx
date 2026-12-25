"use client";
import { Checkbox } from "@/lib/components/ui/checkbox";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import { ToolbarEditor } from "@/lib/components/ui/toolbar-editor";
import type { NoticeInput } from "@/lib/content";
import {
  EditorDialog,
  PublishField,
  TimeField,
} from "@/services/admin/_components/content";
import { useAdminNotices } from "@/services/admin/state/notices";

export function NoticeEditor() {
  const notices = useAdminNotices((s) => ({
    draft: s.draft,
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const { draft, actions } = notices;
  const update = (change: Partial<NoticeInput>) =>
    actions.setDraft({ ...draft, ...change });
  return (
    <EditorDialog
      open
      title={draft.id ? "공지 수정" : "공지 쓰기"}
      description="제목과 내용을 적고 공개할 때를 정합니다."
      busy={notices.busy}
      error={notices.error}
      onSave={() => void actions.save()}
      onClose={actions.close}
    >
      <TextField label="제목" required>
        <Input
          value={draft.title}
          maxLength={120}
          onChange={(event) => update({ title: event.target.value })}
          required
        />
      </TextField>
      <div className="grid gap-4 sm:grid-cols-2">
        <PublishField
          value={draft.status}
          onChange={(status) => update({ status })}
        />
        <TimeField
          label="공개 시각"
          helperText="비우면 공개할 때 바로 나옵니다."
          value={draft.publishedAt}
          onChange={(publishedAt) => update({ publishedAt })}
        />
      </div>
      <label className="flex items-center gap-2 text-body-sm">
        <Checkbox
          checked={draft.pinned}
          onCheckedChange={(pinned) => update({ pinned: pinned === true })}
        />
        맨 위에 고정
      </label>
      <div className="space-y-1.5">
        <p className="text-label font-semibold">내용</p>
        <ToolbarEditor
          defaultValue={draft.content}
          onChange={(content) => update({ content })}
          aria-label="공지 내용"
        />
      </div>
    </EditorDialog>
  );
}
