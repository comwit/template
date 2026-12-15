"use client";
import Link from "next/link";
import { useCatalog } from "@/services/app/state/catalog";
import { ProductCard } from "@/services/app/_components/product-card";
import type { ReactNode } from "react";
export function HomeContent({ newArrivals }: { newArrivals: ReactNode }) {
  const home = useCatalog((s) => s.home.suspend()).data;
  if (!home) return null;
  return (
    <main className="shop-home">
      {home.banners.length > 0 && (
        <section aria-label="스토어 배너" className="shop-banners">
          {home.banners.map((banner, index) => (
            <Link
              key={banner.image.url + index}
              href={banner.href}
              className="shop-banner"
            >
              <img
                src={banner.image.url}
                width={banner.image.width}
                height={banner.image.height}
                alt={banner.alt}
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
              />
            </Link>
          ))}
        </section>
      )}
      {home.categories.length > 0 && (
        <nav aria-label="상품 카테고리" className="shop-categories">
          <Link href="/products">전체</Link>
          {home.categories.map((category) => (
            <Link key={category.id} href={`/products?category=${category.id}`}>
              {category.name}
            </Link>
          ))}
        </nav>
      )}
      {home.collections.map((collection, index) => (
        <section key={collection.title + index} className="shop-section">
          <h2>{collection.title}</h2>
          <ul className="shop-product-grid">
            {collection.products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {newArrivals}
    </main>
  );
}
