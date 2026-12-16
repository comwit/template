"use client";

import { Suspense, use } from "react";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { storefrontText as text } from "@/lib/ui-text";
import { ProductListSkeleton } from "./skeleton";
import { Catalog } from "./catalog";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function Products({ searchParams }: Props) {
  return (
    <AppScreen bar="tab" title={text.pages.products}>
      <main className="shop-section">
        <Suspense fallback={<ProductListSkeleton />}>
          <RouteCatalog searchParams={searchParams} />
        </Suspense>
      </main>
    </AppScreen>
  );
}

function RouteCatalog({ searchParams }: Props) {
  // Next keeps this page mounted during exit. Its own searchParams stay scoped to this entry.
  const query = use(searchParams);
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === "string") params.set(key, value);
    else value?.forEach((item) => params.append(key, item));
  }
  return <Catalog params={params} />;
}
