"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/lib/components/ui/button";
import { EmptyState } from "@/lib/components/ui/empty-state";
import { Input } from "@/lib/components/ui/input";
import { storefrontText as text } from "@/lib/ui-text";
import { useCatalog } from "@/services/app/state/catalog";
import { ProductList } from "./product-list";
import { ProductListSkeleton } from "./skeleton";

export function Catalog({ params }: { params: URLSearchParams }) {
  const router = useRouter();
  const categories = useCatalog((s) => s.categories.suspend());
  const categoryId = params.get("category");
  const selected = categories.data.find((c) => c.id === categoryId);
  const search = params.get("search") ?? "";

  function changeFilter(key: "category" | "search", value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    return next.size ? "/products?" + next.toString() : "/products";
  }

  if (categories.isError) return <p role="alert">{categories.error}</p>;

  return (
    <>
      <h1 className="shop-page-title">{selected?.name ?? text.allProducts}</h1>
      <form
        className="shop-search"
        key={search}
        onSubmit={(event) => {
          event.preventDefault();
          const value = new FormData(event.currentTarget).get("search");
          router.push(changeFilter("search", String(value ?? "").trim()));
        }}
      >
        <Input
          name="search"
          defaultValue={search}
          maxLength={120}
          aria-label={text.searchProducts}
          placeholder={text.searchProducts}
        />
        <Button type="submit">{text.search}</Button>
      </form>
      {categories.data.length > 0 && (
        <nav className="shop-filters" aria-label={text.categories}>
          <Link
            href={changeFilter("category", "")}
            aria-current={!categoryId ? "page" : undefined}
          >
            {text.allCategories}
          </Link>
          {categories.data.map((c) => (
            <Link
              key={c.id}
              href={changeFilter("category", c.id)}
              aria-current={categoryId === c.id ? "page" : undefined}
            >
              {c.name}
            </Link>
          ))}
        </nav>
      )}
      {categoryId && !selected ? (
        <EmptyState title={text.empty} />
      ) : (
        <Suspense key={params.toString()} fallback={<ProductListSkeleton />}>
          <ProductList params={params} />
        </Suspense>
      )}
    </>
  );
}
