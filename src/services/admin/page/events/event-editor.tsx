"use client";
import type { EventDraft } from "@/lib/content";
import {
  ContentBlocks,
  EditorDialog,
  HeadingFields,
  PeriodField,
  PhotoField,
  PublishField,
} from "@/services/admin/_components/content";
import { useAdminEvents } from "@/services/admin/state/events";
import { CouponSelect } from "./coupon-select";

export function EventEditor() {
  const events = useAdminEvents((s) => ({
    draft: s.draft,
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const { draft, actions } = events;
  const update = (change: Partial<EventDraft>) =>
    actions.setDraft({ ...draft, ...change });
  return (
    <EditorDialog
      open
      title={draft.id ? "이벤트 수정" : "이벤트 등록"}
      description="제목, 사진, 기간과 본문을 정합니다."
      busy={events.busy}
      error={events.error}
      onSave={() => void actions.save()}
      onClose={actions.close}
    >
      <div className="space-y-4">
        <HeadingFields
          title={draft.title}
          summary={draft.summary}
          slug={draft.slug}
          path="/events/"
          onChange={update}
        />
        <PhotoField
          label="대표 사진 (필수)"
          helperText="목록과 상세 맨 위에 나옵니다. 가로로 긴 사진이 잘 맞습니다."
          image={draft.image}
          onChange={(image) => update({ image })}
        />
        <PhotoField
          label="휴대폰 사진"
          helperText="세로 사진입니다. 비우면 대표 사진을 씁니다."
          image={draft.mobileImage}
          onChange={(mobileImage) => update({ mobileImage })}
        />
        <PeriodField
          startsAt={draft.startsAt}
          endsAt={draft.endsAt}
          onChange={update}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <PublishField
            value={draft.status}
            onChange={(status) => update({ status })}
          />
          <CouponSelect
            value={draft.couponId}
            onChange={(couponId) => update({ couponId })}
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
