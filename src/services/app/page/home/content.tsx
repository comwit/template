"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import type { SectionView, StorefrontView } from "@/lib/storefront";
import { storefrontText } from "@/lib/ui-text";
import { useCatalog } from "@/services/app/state/catalog";
import { ProductCard } from "@/services/app/_components/product-card";
import { ReviewCards } from "@/services/app/_components/review-cards";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import {
  ArticleCards,
  EventCards,
} from "@/services/app/_components/story-cards";
import { BannerRail } from "./banner-rail";

/** 관리자가 정한 순서대로 그린다. 켜져 있고 내용이 있는 구역만 온다. */
export function HomeContent() {
  const home = useCatalog((s) => s.home.suspend()).data;
  if (!home) return null;
  return (
    <main className="shop-home">
      {home.sections.map((section, index) => (
        <Section key={index} section={section} home={home} />
      ))}
      <ShopFooter />
    </main>
  );
}

function Section({
  section,
  home,
}: {
  section: SectionView;
  home: StorefrontView;
}) {
  if (section.type === "banners") return <BannerRail banners={home.banners} />;
  if (section.type === "categories")
    return (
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
    );
  if (section.type === "products")
    return (
      <Block
        title={
          section.title ||
          (section.source === "best"
            ? storefrontText.bestSellers
            : storefrontText.newArrivals)
        }
      >
        <ul className="shop-product-grid">
          {section.image && (
            <li className="shop-section-photo">
              <img
                src={section.image.url}
                width={section.image.width}
                height={section.image.height}
                alt=""
                loading="lazy"
              />
            </li>
          )}
          {section.products.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      </Block>
    );
  if (section.type === "events")
    return (
      <Block title={section.title || "이벤트"} href="/events">
        <EventCards events={section.events} />
      </Block>
    );
  if (section.type === "articles")
    return (
      <Block title={section.title || "매거진"} href="/magazine">
        <ArticleCards articles={section.articles} />
      </Block>
    );
  return (
    <Block title={section.title || "리뷰"}>
      <ReviewCards reviews={section.reviews} />
    </Block>
  );
}

function Block({
  title,
  href,
  children,
}: {
  title: string;
  /** 있으면 제목 옆에 전체 보기를 둔다. */
  href?: string;
  children: ReactNode;
}) {
  return (
    <section className="shop-section">
      <h2>
        {title}
        {href && <Link href={href}>전체 보기</Link>}
      </h2>
      {children}
    </section>
  );
}
