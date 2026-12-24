"use client";
import Link from "next/link";
import { BannerRail } from "./banner-rail";
import { useCatalog } from "@/services/app/state/catalog";
import { ProductCard } from "@/services/app/_components/product-card";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import type { ReactNode } from "react";
export function HomeContent({ newArrivals }: { newArrivals: ReactNode }) {
  const home = useCatalog((s) => s.home.suspend()).data;
  if (!home) return null;
  return (
    <main className="shop-home">
      {home.banners.length > 0 && <BannerRail banners={home.banners} />}
      {home.categories.length > 0 && (
        <nav aria-label="상품 카테고리" className="shop-categories">
          <Link href="/products">전체</Link>
          {home.categories.map((category) => (
            <Link key={category.id} href={`/products?category=${category.id}`}>
              {category.image && (
                <img
                  src={category.image.thumb ?? category.image.url}
                  width={category.image.width}
                  height={category.image.height}
                  alt=""
                />
              )}
              {category.name}
            </Link>
          ))}
        </nav>
      )}
      {home.collections.map((collection, index) => (
        <section key={collection.title + index} className="shop-section">
          <h2>{collection.title}</h2>
          <ul className="shop-product-grid">
            {collection.image && (
              <li className="shop-section-photo">
                <img
                  src={collection.image.url}
                  width={collection.image.width}
                  height={collection.image.height}
                  alt=""
                  loading="lazy"
                />
              </li>
            )}
            {collection.products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {newArrivals}
      <ShopFooter />
    </main>
  );
}
