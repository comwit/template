"use client";
import { Suspense, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { Input } from "@/lib/components/ui/input";
import { Button } from "@/lib/components/ui/button";
export { ProductList } from "./product-list";
export { ProductListSkeleton } from "./skeleton";
export default function Products({ children }: { children: ReactNode }) {
  return (
    <AppScreen bar="tab" title="상품">
      <main className="shop-section">
        <h1 className="shop-page-title">전체 상품</h1>
        <Suspense fallback={<Input aria-label="상품 검색" disabled />}>
          <ProductSearch />
        </Suspense>
        {children}
      </main>
    </AppScreen>
  );
}

function ProductSearch() {
  const router = useRouter();
  const params = useSearchParams();
  return (
    <form
      className="shop-search"
      onSubmit={(event) => {
        event.preventDefault();
        const query = new URLSearchParams(params.toString());
        query.set(
          "search",
          String(new FormData(event.currentTarget).get("search") || ""),
        );
        query.delete("page");
        router.push("/products?" + query.toString());
      }}
    >
      <Input
        name="search"
        defaultValue={params.get("search") ?? ""}
        aria-label="상품 검색"
        placeholder="상품 검색"
      />
      <Button type="submit">검색</Button>
    </form>
  );
}
