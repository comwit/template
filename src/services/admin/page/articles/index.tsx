"use client";
import type { ColumnDef } from "@tanstack/react-table";
import type { ArticleRow } from "@/lib/content";
import { StatusBadge } from "@/services/admin/_components/commerce";
import {
  ContentList,
  RowActions,
  TitleCell,
} from "@/services/admin/_components/content";
import { useAdminArticles } from "@/services/admin/state/articles";
import { ArticleEditor } from "./article-editor";

export default function ArticlesPage() {
  const articles = useAdminArticles((s) => ({
    list: s.list.load({
      filter: s.filter,
      pageable: { page: s.page, limit: 20 },
    }),
    filter: s.filter,
    busy: s.isSaving,
    open: s.editorOpen,
    actions: s.actions,
  }));
  const { actions } = articles;
  const columns: ColumnDef<ArticleRow>[] = [
    {
      accessorKey: "title",
      header: "글",
      cell: ({ row: { original } }) => (
        <TitleCell
          title={original.title}
          note={original.summary}
          image={original.image}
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
              ? "/magazine/" + original.slug
              : undefined
          }
          busy={articles.busy}
          onEdit={() => void actions.edit(original.id)}
          onRemove={() => void actions.remove(original.id)}
        />
      ),
    },
  ];
  return (
    <>
      <ContentList
        title="매거진"
        addLabel="글 쓰기"
        onAdd={actions.openNew}
        query={articles.list}
        columns={columns}
        statuses={[
          { value: "published", label: "공개" },
          { value: "scheduled", label: "예약" },
          { value: "draft", label: "초안" },
        ]}
        filter={articles.filter}
        onFilter={actions.setFilter}
        onPage={actions.setPage}
        onRefresh={() => void actions.refresh()}
      />
      {articles.open && <ArticleEditor />}
    </>
  );
}
