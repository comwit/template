"use client";
import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Eye, EyeOff, MessageSquareReply, Pin, PinOff } from "lucide-react";
import { Button } from "@/lib/components/ui/button";
import type { ReviewRow } from "@/lib/content";
import { IconAction, StatusBadge } from "@/services/admin/_components/commerce";
import { ContentList } from "@/services/admin/_components/content";
import { useAdminReviews } from "@/services/admin/state/reviews";
import { ReplyDialog } from "./reply-dialog";

export default function ReviewsPage() {
  const reviews = useAdminReviews((s) => ({
    list: s.list.load({
      filter: s.filter,
      pageable: { page: s.page, limit: 20 },
    }),
    filter: s.filter,
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const [target, setTarget] = useState<ReviewRow | null>(null);
  const { actions } = reviews;
  const columns: ColumnDef<ReviewRow>[] = [
    {
      accessorKey: "content",
      header: "리뷰",
      cell: ({ row: { original } }) => (
        <div className="max-w-md min-w-60 space-y-1">
          <p className="text-caption text-muted-foreground">
            {original.productName} · {original.optionLabel}
          </p>
          <Button
            variant="plain"
            size="none"
            className="line-clamp-2 text-left text-body-sm whitespace-normal"
            onClick={() => setTarget(original)}
          >
            {original.content}
          </Button>
          {original.images.length > 0 && (
            <div className="flex gap-1.5">
              {original.images.map((image) => (
                <img
                  key={image.url}
                  src={image.thumb ?? image.url}
                  width={image.width}
                  height={image.height}
                  alt=""
                  className="size-10 rounded-control object-cover"
                />
              ))}
            </div>
          )}
          {original.reply && (
            <p className="text-caption text-muted-foreground">
              답글: {original.reply}
            </p>
          )}
        </div>
      ),
    },
    {
      accessorKey: "rating",
      header: "별점",
      cell: ({ row: { original } }) => (
        <span className="tabular-nums">{original.rating}점</span>
      ),
    },
    {
      accessorKey: "author",
      header: "쓴 사람",
      cell: ({ row: { original } }) => (
        <div className="whitespace-nowrap">
          {original.author}
          <p className="text-caption text-muted-foreground">
            {original.dateLabel}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "상태",
      cell: ({ row: { original } }) => (
        <div className="flex flex-wrap gap-1">
          <StatusBadge
            status={original.status === "visible" ? "active" : "cancelled"}
            label={original.statusLabel}
          />
          {original.featured && <StatusBadge status="done" label="대표" />}
        </div>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row: { original } }) => (
        <div className="flex justify-end gap-1">
          <IconAction
            icon={MessageSquareReply}
            label="답글 쓰기"
            disabled={reviews.busy}
            onClick={() => setTarget(original)}
          />
          <IconAction
            icon={original.featured ? PinOff : Pin}
            label={original.featured ? "대표에서 내리기" : "대표로 걸기"}
            disabled={reviews.busy}
            onClick={() =>
              void actions.manage(original.id, { featured: !original.featured })
            }
          />
          <IconAction
            icon={original.status === "visible" ? EyeOff : Eye}
            label={original.status === "visible" ? "숨기기" : "다시 보이기"}
            disabled={reviews.busy}
            onClick={() =>
              void actions.manage(original.id, {
                status: original.status === "visible" ? "hidden" : "visible",
              })
            }
          />
        </div>
      ),
    },
  ];
  return (
    <>
      <ContentList
        title="리뷰"
        description="대표로 건 리뷰는 홈과 상품 상세의 맨 앞에 나옵니다."
        query={reviews.list}
        columns={columns}
        statuses={[
          { value: "unanswered", label: "답글 없음" },
          { value: "featured", label: "대표" },
          { value: "visible", label: "공개" },
          { value: "hidden", label: "숨김" },
        ]}
        filter={reviews.filter}
        onFilter={actions.setFilter}
        onPage={actions.setPage}
        onRefresh={() => void actions.refresh()}
      />
      {target && (
        <ReplyDialog
          key={target.id}
          review={target}
          busy={reviews.busy}
          error={reviews.error}
          onSave={async (reply) => {
            if (await actions.manage(target.id, { reply })) setTarget(null);
          }}
          onClose={() => setTarget(null)}
        />
      )}
    </>
  );
}
