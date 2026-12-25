"use client";
import { useState } from "react";
import { Alert } from "@/lib/components/ui/alert";
import { Button } from "@/lib/components/ui/button";
import type { StorefrontDocument } from "@/lib/storefront";
import { AdminPage, AdminPageHeader } from "@/services/admin/_components";
import { QueryMessage } from "@/services/admin/_components/commerce";
import { useStorefront } from "@/services/admin/state/storefront";
import { AnnouncementsEditor } from "./announcements-editor";
import { BannersEditor } from "./banners-editor";
import { SectionsEditor } from "./sections-editor";

export default function StorefrontPage() {
  const storefront = useStorefront((s) => ({
    data: s.data.load(),
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const { data } = storefront;
  return (
    <QueryMessage
      isError={data.isError}
      isLoading={data.isLoading || !data.isSuccess}
      error={data.error}
      onRetry={() => void storefront.actions.refresh()}
    >
      {data.data && (
        <Editor
          key={JSON.stringify(data.data)}
          initial={data.data}
          busy={storefront.busy}
          error={storefront.error}
          onSave={(input) => void storefront.actions.save(input)}
        />
      )}
    </QueryMessage>
  );
}

function Editor({
  initial,
  busy,
  error,
  onSave,
}: {
  initial: StorefrontDocument;
  busy: boolean;
  error: string | null;
  onSave(input: StorefrontDocument): void;
}) {
  const [draft, setDraft] = useState(initial);
  const update = (change: Partial<StorefrontDocument>) =>
    setDraft((old) => ({ ...old, ...change }));
  return (
    <AdminPage width="4xl">
      <AdminPageHeader
        title="홈 화면"
        description="고친 뒤 저장하면 손님 화면에 나옵니다."
        action={
          <Button disabled={busy} onClick={() => onSave(draft)}>
            {busy ? "저장 중…" : "홈 저장"}
          </Button>
        }
      />
      {error && <Alert tone="destructive">{error}</Alert>}
      <AnnouncementsEditor
        items={draft.announcements}
        onChange={(announcements) => update({ announcements })}
      />
      <SectionsEditor
        sections={draft.sections}
        onChange={(sections) => update({ sections })}
      />
      <BannersEditor
        banners={draft.banners}
        onChange={(banners) => update({ banners })}
      />
    </AdminPage>
  );
}
