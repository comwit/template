"use client";
import type { ColumnDef } from "@tanstack/react-table";
import type { NoticeRow } from "@/lib/content";
import { StatusBadge } from "@/services/admin/_components/commerce";
import {
  ContentList,
  RowActions,
  TitleCell,
} from "@/services/admin/_components/content";
import { useAdminNotices } from "@/services/admin/state/notices";
import { NoticeEditor } from "./notice-editor";

export function NoticeList() {
  const notices = useAdminNotices((s) => ({
    list: s.list.load({
      filter: s.filter,
      pageable: { page: s.page, limit: 20 },
    }),
    filter: s.filter,
    busy: s.isSaving,
    open: s.editorOpen,
    actions: s.actions,
  }));
  const { actions } = notices;
  const columns: ColumnDef<NoticeRow>[] = [
    {
      accessorKey: "title",
      header: "제목",
      cell: ({ row: { original } }) => (
        <TitleCell
          title={original.title}
          note={original.pinned ? "맨 위에 고정" : undefined}
          onEdit={() => void actions.edit(original.id)}
        />
      ),
    },
    { accessorKey: "dateLabel", header: "공개일" },
    {
      accessorKey: "status",
      header: "상태",
      cell: ({ row: { original } }) => (
        <StatusBadge status={original.status} label={original.statusLabel} />
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row: { original } }) => (
        <RowActions
          name={original.title}
          href={
            original.status === "published"
              ? "/notices/" + original.id
              : undefined
          }
          busy={notices.busy}
          onEdit={() => void actions.edit(original.id)}
          onRemove={() => void actions.remove(original.id)}
        />
      ),
    },
  ];
  return (
    <>
      <ContentList
        title="공지"
        addLabel="공지 쓰기"
        onAdd={actions.openNew}
        query={notices.list}
        columns={columns}
        statuses={[
          { value: "published", label: "공개" },
          { value: "scheduled", label: "예약" },
          { value: "draft", label: "초안" },
        ]}
        filter={notices.filter}
        onFilter={actions.setFilter}
        onPage={actions.setPage}
        onRefresh={() => void actions.refresh()}
      />
      {notices.open && <NoticeEditor />}
    </>
  );
}
