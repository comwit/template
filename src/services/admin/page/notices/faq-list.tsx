"use client";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { Button } from "@/lib/components/ui/button";
import { freshFaq, type FaqRow } from "@/lib/content";
import { AdminPage, AdminPageHeader } from "@/services/admin/_components";
import {
  CommerceTable,
  StatusBadge,
} from "@/services/admin/_components/commerce";
import { RowActions, TitleCell } from "@/services/admin/_components/content";
import { useAdminNotices } from "@/services/admin/state/notices";
import { FaqEditor } from "./faq-editor";

export function FaqList() {
  const notices = useAdminNotices((s) => ({
    list: s.faqs.load({
      filter: { search: "", status: "" },
      pageable: { page: s.faqPage, limit: 20 },
    }),
    draft: s.faqDraft,
    busy: s.isSaving,
    actions: s.actions,
  }));
  const { actions, list } = notices;
  const edit = ({ id, question, answer, position, status }: FaqRow) =>
    actions.openFaq({ id, question, answer, position, status });
  const columns: ColumnDef<FaqRow>[] = [
    { accessorKey: "position", header: "순서" },
    {
      accessorKey: "question",
      header: "질문",
      cell: ({ row: { original } }) => (
        <TitleCell title={original.question} onEdit={() => edit(original)} />
      ),
    },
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
          name={original.question}
          busy={notices.busy}
          onEdit={() => edit(original)}
          onRemove={() => void actions.removeFaq(original.id)}
        />
      ),
    },
  ];
  return (
    <AdminPage width="6xl">
      <AdminPageHeader
        title="자주 묻는 것"
        action={
          <Button
            onClick={() =>
              actions.openFaq({ ...freshFaq(), position: list.data.total + 1 })
            }
          >
            <Plus className="size-4" aria-hidden="true" />
            질문 넣기
          </Button>
        }
      />
      <CommerceTable
        query={list}
        columns={columns}
        onPageChange={actions.setFaqPage}
      />
      {notices.draft && <FaqEditor draft={notices.draft} />}
    </AdminPage>
  );
}
