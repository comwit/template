"use client";
import { Suspense, type ReactNode } from "react";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { HomeContent } from "./content";
export { NewArrivals } from "./new-arrivals";
export { NewArrivalsSkeleton } from "./skeleton";
export default function Home({ newArrivals }: { newArrivals: ReactNode }) {
  return (
    <AppScreen>
      <Suspense
        fallback={
          <div className="shop-loading" role="status">
            상품을 불러오는 중…
          </div>
        }
      >
        <HomeContent newArrivals={newArrivals} />
      </Suspense>
    </AppScreen>
  );
}
