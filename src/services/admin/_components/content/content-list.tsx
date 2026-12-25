"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/lib/components/ui/button";
import type { ListFilter } from "@/lib/commerce";
import type { ImageAsset } from "@/lib/image";
import { AdminPage } from "../admin-page";
import { AdminPageHeader } from "../admin-page-header";
import {
  CommerceTable,
  CommerceToolbar,
  FilterSelect,
  IconAction,
  type ListQuery,
} from "../commerce";

/** 이벤트, 쿠폰, 매거진, 공지, 리뷰가 함께 쓰는 목록 화면. */
export function ContentList<T>({
  title,
  description,
  addLabel,
  onAdd,
  query,
  columns,
  statuses,
  filter,
  onFilter,
  onPage,
  onRefresh,
}: {
  title: string;
  description?: ReactNode;
  addLabel?: string;
  onAdd?(): void;
  query: ListQuery<T>;
  columns: ColumnDef<T>[];
  statuses: { value: string; label: string }[];
  filter: ListFilter;
  onFilter(filter: Partial<ListFilter>): void;
  onPage(page: number): void;
  onRefresh(): void;
}) {
  return (
    <AdminPage width="6xl">
      <AdminPageHeader
        title={title}
        description={description}
        action={
          onAdd && (
            <Button onClick={onAdd}>
              <Plus className="size-4" aria-hidden="true" />
              {addLabel}
            </Button>
          )
        }
      />
      <CommerceTable
        query={query}
        columns={columns}
        onPageChange={onPage}
        toolbar={
          <CommerceToolbar
            search={filter.search}
            onSearch={(search) => onFilter({ search })}
            onRefresh={onRefresh}
          >
            <FilterSelect
              value={filter.status}
              onChange={(status) => onFilter({ status })}
              options={statuses}
            />
          </CommerceToolbar>
        }
      />
    </AdminPage>
  );
}

/** 사진과 제목. 누르면 고치는 창이 열린다. */
export function TitleCell({
  title,
  note,
  image,
  onEdit,
}: {
  title: string;
  note?: ReactNode;
  image?: ImageAsset | null;
  onEdit(): void;
}) {
  return (
    <div className="flex min-w-48 items-center gap-3">
      {image && (
        <img
          src={image.thumb ?? image.url}
          width={image.width}
          height={image.height}
          alt=""
          className="h-10 w-14 rounded-control object-cover"
        />
      )}
      <div className="min-w-0">
        <Button
          variant="link"
          className="h-auto max-w-80 justify-start p-0 text-left text-body-sm font-semibold"
          onClick={onEdit}
        >
          <span className="truncate">{title}</span>
        </Button>
        {note && (
          <div className="truncate text-caption text-muted-foreground">
            {note}
          </div>
        )}
      </div>
    </div>
  );
}

export function RowActions({
  name,
  href,
  busy,
  onEdit,
  onRemove,
}: {
  name: string;
  /** 손님 화면 주소. 공개한 것만 넣는다. */
  href?: string;
  busy?: boolean;
  onEdit(): void;
  onRemove(): void;
}) {
  return (
    <div className="flex justify-end gap-1">
      {href && (
        <Button
          asChild
          size="icon"
          variant="ghost"
          className="size-9 rounded-control"
        >
          <Link
            href={href}
            target="_blank"
            rel="noreferrer"
            title="손님 화면 보기"
            aria-label={`${name} 손님 화면 보기`}
          >
            <ExternalLink className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      )}
      <IconAction
        icon={Pencil}
        label={`${name} 수정`}
        onClick={onEdit}
        disabled={busy}
      />
      <IconAction
        icon={Trash2}
        label={`${name} 지우기`}
        onClick={onRemove}
        disabled={busy}
      />
    </div>
  );
}
