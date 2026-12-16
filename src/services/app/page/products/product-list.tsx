"use client";

import { useCatalog } from "@/services/app/state/catalog";
import { storefrontText } from "@/lib/ui-text";
import { EmptyState } from "@/lib/components/ui/empty-state";
import { Pager } from "@/lib/components/ui/pager";
import { ProductCard } from "@/services/app/_components/product-card";

// 이 목록이 받은 URL 조건을 사용한다. 상세로 전환하는 중에도 목록의 조건은 바뀌지 않는다.
export function ProductList({ params }: { params: URLSearchParams }) {
  const categoryId = params.get("category") || undefined;
  const search = (params.get("search") ?? "").trim().slice(0, 120);
  const raw = Number(params.get("page"));
  const page = Number.isInteger(raw) && raw > 0 && raw <= 100_000 ? raw : 1;
  const catalog = useCatalog((state) => ({
    list: state.list.suspend({
      filter: { ...state.filter, categoryId, search },
      pageable: { page, limit: 20 },
    }),
    actions: state.actions,
  }));
  const list = catalog.list;

  if (list.isError)
    return <p className="mt-8 text-body text-destructive">{list.error}</p>;
  if (list.data.items.length === 0)
    return <EmptyState className="mt-8" title={storefrontText.empty} />;

  return (
    <>
      <ul aria-busy={list.isFetching} className="shop-product-grid">
        {list.data.items.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
      <Pager
        className="mt-10"
        page={list.data.page}
        totalPages={list.data.totalPages}
        onChange={(page) =>
          catalog.actions.navigatePage(page, params.toString())
        }
      />
    </>
  );
}
