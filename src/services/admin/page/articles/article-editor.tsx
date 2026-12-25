"use client";
import type { ArticleDraft } from "@/lib/content";
import {
  ContentBlocks,
  EditorDialog,
  HeadingFields,
  PhotoField,
  PublishField,
  TimeField,
} from "@/services/admin/_components/content";
import { useAdminArticles } from "@/services/admin/state/articles";

export function ArticleEditor() {
  const articles = useAdminArticles((s) => ({
    draft: s.draft,
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const { draft, actions } = articles;
  const update = (change: Partial<ArticleDraft>) =>
    actions.setDraft({ ...draft, ...change });
  return (
    <EditorDialog
      open
      title={draft.id ? "글 수정" : "글 쓰기"}
      description="제목, 사진과 본문을 정합니다."
      busy={articles.busy}
      error={articles.error}
      onSave={() => void actions.save()}
      onClose={actions.close}
    >
      <div className="space-y-4">
        <HeadingFields
          title={draft.title}
          summary={draft.summary}
          slug={draft.slug}
          path="/magazine/"
          onChange={update}
        />
        <PhotoField
          label="대표 사진 (필수)"
          helperText="목록과 글 맨 위에 나옵니다."
          image={draft.image}
          onChange={(image) => update({ image })}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <PublishField
            value={draft.status}
            onChange={(status) => update({ status })}
          />
          <TimeField
            label="공개 시각"
            helperText="비우면 공개할 때 바로 나옵니다. 앞날로 정하면 그때 나옵니다."
            value={draft.publishedAt}
            onChange={(publishedAt) => update({ publishedAt })}
          />
        </div>
      </div>
      <ContentBlocks
        blocks={draft.body}
        onChange={(body) => update({ body })}
      />
    </EditorDialog>
  );
}
