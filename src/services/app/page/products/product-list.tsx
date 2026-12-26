"use client";

import Link from "next/link";
import { useCatalog } from "@/services/app/state/catalog";
import type { ProductFilter } from "@/lib/course";
import { courseText } from "@/lib/ui-text";
import { Input } from "@/lib/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/lib/components/ui/select";
import { Pager } from "@/lib/components/ui/pager";
import { EmptyState } from "@/lib/components/ui/empty-state";

// 읽는 상태: useCatalog products(.suspend — 필터·페이지는 모델의 productFilter/productPage), categories(.suspend).
// CourseList 와 같은 규칙: 직접 진입은 SSR, 다시 돌아오면 캐시로 바로, 필터·페이지 변경은 keepPreviousData 로 지금 목록 유지.
// 카드는 평범한 <Link>. product query 의 `seed` 가 이 목록 항목으로 상세 첫 화면을 바로 그린다(state.ai.md → Detail seed).
// 선택 상자의 글자는 SelectValue 에 직접 넣는다. 비워 두면 상세로 넘어가는 동안 나가는 목록에서 글자가 사라진다.
const ALL = "all";
const KINDS = [
  { value: "file", label: "파일" },
  { value: "bundle", label: "강의 묶음" },
] as const;
const SORTS = [
  { value: "latest", label: "최신순" },
  { value: "popular", label: "인기순" },
  { value: "price_asc", label: "낮은 가격순" },
  { value: "price_desc", label: "높은 가격순" },
] as const;

export function ProductList() {
  const catalog = useCatalog((state) => ({
    list: state.products.suspend({
      filter: state.productFilter,
      pageable: { page: state.productPage, limit: 20 },
    }),
    filter: state.productFilter,
    categories: state.categories.suspend(),
    actions: state.actions,
  }));
  const list = catalog.list;
  const change = (filter: Partial<ProductFilter>) =>
    catalog.actions.setProductFilter(filter);

  return (
    <>

      <div className="mt-6 flex flex-wrap gap-2">
        <Input
          placeholder={courseText.search}
          defaultValue={catalog.filter.search}
          onKeyDown={(event) => {
            if (event.key === "Enter")
              change({
                search: event.currentTarget.value,
              });
          }}
          className="w-60 max-md:w-full"
        />
        <Select
          value={catalog.filter.category || ALL}
          onValueChange={(value) =>
            change({
              category: value === ALL ? "" : value,
            })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder={courseText.all}>
              {catalog.categories.data.find(
                (category) => category.slug === catalog.filter.category,
              )?.name ?? courseText.all}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{courseText.all}</SelectItem>
            {catalog.categories.data.map((category) => (
              <SelectItem key={category.id} value={category.slug}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={catalog.filter.kind || ALL}
          onValueChange={(value) =>
            change({
              kind: value === ALL ? "" : value,
            })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder={courseText.all}>
              {KINDS.find((kind) => kind.value === catalog.filter.kind)?.label ??
                courseText.all}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{courseText.all}</SelectItem>
            {KINDS.map((kind) => (
              <SelectItem key={kind.value} value={kind.value}>
                {kind.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={catalog.filter.sort}
          onValueChange={(value) =>
            change({
              sort: value as (typeof SORTS)[number]["value"],
            })
          }
        >
          <SelectTrigger>
            <SelectValue>
              {SORTS.find((sort) => sort.value === catalog.filter.sort)?.label}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {SORTS.map((sort) => (
              <SelectItem key={sort.value} value={sort.value}>
                {sort.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {list.isError ? (
        <p className="mt-8 text-body text-destructive">{list.error}</p>
      ) : list.data.items.length === 0 ? (
        <EmptyState className="mt-8" title={courseText.empty} />
      ) : (
        <ul
          aria-busy={list.isFetching}
          className="mt-8 flex flex-col gap-4">
          {list.data.items.map((product) => (
            <li key={product.id}>
              <Link href={`/products/${product.id}`} className="block">
                {product.thumbnail ? (
                  <img
                    src={product.thumbnail.thumb ?? product.thumbnail.url}
                    width={product.thumbnail.width}
                    height={product.thumbnail.height}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-32 w-auto"
                  />
                ) : null}
                <p className="text-title-md">{product.title}</p>
                <p className="text-body-sm text-soft-foreground">{product.summary}</p>
                <p className="text-body-sm text-muted-foreground">
                  {product.kindLabel} · {product.categoryName ?? "—"} · 파일{" "}
                  {product.fileCount}개
                  {product.courseCount > 0 ? ` · 강의 ${product.courseCount}개` : ""}
                </p>
                <p className="text-body">
                  {product.priceLabel}
                  {product.originalPriceLabel ? (
                    <span className="ml-2 text-muted-foreground line-through">
                      {product.originalPriceLabel}
                    </span>
                  ) : null}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Pager
        page={list.data.page}
        totalPages={list.data.totalPages}
        onChange={(page) => catalog.actions.setProductPage(page)}
      />
    </>
  );
}
