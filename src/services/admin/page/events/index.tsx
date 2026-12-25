"use client";
import type { ColumnDef } from "@tanstack/react-table";
import type { EventRow } from "@/lib/content";
import { StatusBadge } from "@/services/admin/_components/commerce";
import {
  ContentList,
  RowActions,
  TitleCell,
} from "@/services/admin/_components/content";
import { useAdminEvents } from "@/services/admin/state/events";
import { EventEditor } from "./event-editor";

export default function EventsPage() {
  const events = useAdminEvents((s) => ({
    list: s.list.load({
      filter: s.filter,
      pageable: { page: s.page, limit: 20 },
    }),
    filter: s.filter,
    busy: s.isSaving,
    open: s.editorOpen,
    actions: s.actions,
  }));
  const { actions } = events;
  const columns: ColumnDef<EventRow>[] = [
    {
      accessorKey: "title",
      header: "이벤트",
      cell: ({ row: { original } }) => (
        <TitleCell
          title={original.title}
          note={original.summary}
          image={original.image}
          onEdit={() => void actions.edit(original.id)}
        />
      ),
    },
    { accessorKey: "periodLabel", header: "기간" },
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
            ["open", "ended"].includes(original.status)
              ? "/events/" + original.slug
              : undefined
          }
          busy={events.busy}
          onEdit={() => void actions.edit(original.id)}
          onRemove={() => void actions.remove(original.id)}
        />
      ),
    },
  ];
  return (
    <>
      <ContentList
        title="이벤트"
        description="기획전도 여기서 만듭니다. 정한 시각에 저절로 열리고 닫힙니다."
        addLabel="이벤트 등록"
        onAdd={actions.openNew}
        query={events.list}
        columns={columns}
        statuses={[
          { value: "open", label: "진행 중" },
          { value: "scheduled", label: "예정" },
          { value: "ended", label: "종료" },
          { value: "draft", label: "초안" },
        ]}
        filter={events.filter}
        onFilter={actions.setFilter}
        onPage={actions.setPage}
        onRefresh={() => void actions.refresh()}
      />
      {events.open && <EventEditor />}
    </>
  );
}
