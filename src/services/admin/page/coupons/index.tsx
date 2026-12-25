"use client";
import type { ColumnDef } from "@tanstack/react-table";
import type { CouponRow } from "@/lib/commerce";
import { StatusBadge } from "@/services/admin/_components/commerce";
import {
  ContentList,
  RowActions,
  TitleCell,
} from "@/services/admin/_components/content";
import { useAdminCoupons } from "@/services/admin/state/coupons";
import { CouponEditor } from "./coupon-editor";

export default function CouponsPage() {
  const coupons = useAdminCoupons((s) => ({
    list: s.list.load({
      filter: s.filter,
      pageable: { page: s.page, limit: 20 },
    }),
    filter: s.filter,
    busy: s.isSaving,
    open: s.editorOpen,
    actions: s.actions,
  }));
  const { actions } = coupons;
  const columns: ColumnDef<CouponRow>[] = [
    {
      accessorKey: "name",
      header: "쿠폰",
      cell: ({ row: { original } }) => (
        <TitleCell
          title={original.name}
          note={original.code}
          onEdit={() => void actions.edit(original.id)}
        />
      ),
    },
    {
      accessorKey: "benefitLabel",
      header: "할인",
      cell: ({ row: { original } }) => (
        <div className="whitespace-nowrap">
          <b className="tabular-nums">{original.benefitLabel}</b>
          <p className="text-caption text-muted-foreground">
            {original.conditionLabel}
          </p>
        </div>
      ),
    },
    { accessorKey: "periodLabel", header: "기간" },
    { accessorKey: "issuedLabel", header: "받은 수" },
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
          name={original.name}
          busy={coupons.busy}
          onEdit={() => void actions.edit(original.id)}
          onRemove={() => void actions.remove(original.id)}
        />
      ),
    },
  ];
  return (
    <>
      <ContentList
        title="쿠폰"
        description="주문 한 건에 한 장을 씁니다. 배송비는 깎지 않습니다."
        addLabel="쿠폰 등록"
        onAdd={actions.openNew}
        query={coupons.list}
        columns={columns}
        statuses={[
          { value: "open", label: "진행 중" },
          { value: "scheduled", label: "예정" },
          { value: "ended", label: "종료" },
          { value: "stopped", label: "중지" },
        ]}
        filter={coupons.filter}
        onFilter={actions.setFilter}
        onPage={actions.setPage}
        onRefresh={() => void actions.refresh()}
      />
      {coupons.open && <CouponEditor />}
    </>
  );
}
