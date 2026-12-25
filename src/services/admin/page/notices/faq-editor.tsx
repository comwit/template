"use client";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import { ToolbarEditor } from "@/lib/components/ui/toolbar-editor";
import type { FaqInput } from "@/lib/content";
import {
  EditorDialog,
  PublishField,
} from "@/services/admin/_components/content";
import { useAdminNotices } from "@/services/admin/state/notices";

export function FaqEditor({ draft }: { draft: FaqInput }) {
  const notices = useAdminNotices((s) => ({
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const { actions } = notices;
  const update = (change: Partial<FaqInput>) =>
    actions.openFaq({ ...draft, ...change });
  return (
    <EditorDialog
      open
      title={draft.id ? "질문 수정" : "질문 넣기"}
      description="질문과 답을 적습니다."
      busy={notices.busy}
      error={notices.error}
      onSave={() => void actions.saveFaq()}
      onClose={() => actions.openFaq(null)}
    >
      <TextField label="질문" required>
        <Input
          value={draft.question}
          maxLength={160}
          onChange={(event) => update({ question: event.target.value })}
          required
        />
      </TextField>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="순서" helperText="작은 수가 먼저 나옵니다.">
          <Input
            type="number"
            min={0}
            max={9999}
            value={draft.position}
            onChange={(event) =>
              update({ position: Number(event.target.value) })
            }
          />
        </TextField>
        <PublishField
          value={draft.status}
          onChange={(status) => update({ status })}
        />
      </div>
      <div className="space-y-1.5">
        <p className="text-label font-semibold">답</p>
        <ToolbarEditor
          defaultValue={draft.answer}
          onChange={(answer) => update({ answer })}
          aria-label="답"
        />
      </div>
    </EditorDialog>
  );
}
