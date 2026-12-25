"use client";
import { useState } from "react";
import { X } from "lucide-react";
import { Alert } from "@/lib/components/ui/alert";
import { Button } from "@/lib/components/ui/button";
import { Checkbox } from "@/lib/components/ui/checkbox";
import { Input } from "@/lib/components/ui/input";
import { Pager } from "@/lib/components/ui/pager";
import { useAdminCatalog } from "@/services/admin/state/catalog";

/** 상품을 골라 순서대로 묶는다. 고른 순서가 손님 화면의 순서다. */
export function ProductPicker({
  label,
  limit,
  selected,
  onChange,
}: {
  label: string;
  limit: number;
  selected: string[];
  onChange(productIds: string[]): void;
}) {
  const [open, setOpen] = useState(false);
  const picked = useAdminCatalog((s) =>
    selected.length ? s.picked.load([...selected]) : s.picked,
  );
  const names = new Map(picked.data.map((product) => [product.id, product]));
  return (
    <section aria-label={label} className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-label font-semibold text-foreground">
          {label}{" "}
          <span className="font-normal text-muted-foreground">
            {selected.length}개
          </span>
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? "닫기" : "상품 고르기"}
        </Button>
      </div>
      {selected.length > 0 && (
        <ol className="flex flex-wrap gap-2">
          {selected.map((id, index) => (
            <li
              key={id}
              className="flex items-center gap-1 rounded-control bg-secondary py-1 pr-1 pl-3 text-body-sm"
            >
              <span className="text-muted-foreground tabular-nums">
                {index + 1}
              </span>
              {names.get(id)?.name ?? "불러오는 중"}
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7"
                aria-label={`${names.get(id)?.name ?? "상품"} 빼기`}
                onClick={() => onChange(selected.filter((item) => item !== id))}
              >
                <X />
              </Button>
            </li>
          ))}
        </ol>
      )}
      {open && (
        <Choices limit={limit} selected={selected} onChange={onChange} />
      )}
    </section>
  );
}

function Choices({
  limit,
  selected,
  onChange,
}: {
  limit: number;
  selected: string[];
  onChange(productIds: string[]): void;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const list = useAdminCatalog((s) =>
    s.list.load({
      filter: { search, status: "" },
      pageable: { page, limit: 10 },
    }),
  );
  return (
    <div className="space-y-2 rounded-card border border-border p-3">
      <Input
        aria-label="상품 검색"
        placeholder="상품명 검색"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
          setPage(1);
        }}
      />
      {list.isError && (
        <Alert tone="destructive">상품을 불러오지 못했습니다.</Alert>
      )}
      {list.data.items.map((product) => {
        const checked = selected.includes(product.id);
        const image = product.images[0];
        return (
          <label
            key={product.id}
            className="flex cursor-pointer items-center gap-3 py-1.5 text-body-sm"
          >
            <Checkbox
              checked={checked}
              disabled={!checked && selected.length >= limit}
              onCheckedChange={(next) =>
                onChange(
                  next
                    ? [...new Set([...selected, product.id])]
                    : selected.filter((id) => id !== product.id),
                )
              }
            />
            {image && (
              <img
                src={image.thumb ?? image.url}
                width={image.width}
                height={image.height}
                alt=""
                className="size-9 rounded-control object-cover"
              />
            )}
            {product.name}
            <span className="ml-auto text-caption text-muted-foreground">
              {product.statusLabel}
            </span>
          </label>
        );
      })}
      <Pager
        page={list.data.page}
        totalPages={list.data.totalPages}
        onChange={setPage}
      />
    </div>
  );
}
