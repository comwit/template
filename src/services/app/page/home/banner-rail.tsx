"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@comwit/ui/icons";
import { Button } from "@/lib/components/ui/button";
import { storefrontText as text } from "@/lib/ui-text";
import type { StorefrontView } from "@/lib/storefront";

export function BannerRail({
  banners,
}: {
  banners: StorefrontView["banners"];
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const current = Math.min(index, banners.length - 1);
  function step(direction: number) {
    const el = rail.current;
    if (!el?.clientWidth) return;
    const next = (current + direction + banners.length) % banners.length;
    el.scrollTo({
      left: next * el.clientWidth,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <section aria-label={text.banners} className="relative">
      <div
        className="shop-banners"
        ref={rail}
        onScroll={(event) => {
          const el = event.currentTarget;
          if (el.clientWidth)
            setIndex(Math.max(0, Math.round(el.scrollLeft / el.clientWidth)));
        }}
      >
        {banners.map((banner, i) => (
          <Link
            key={banner.image.url + i}
            href={banner.href}
            className="shop-banner"
            data-titled={banner.title ? true : undefined}
            style={{ background: banner.color }}
          >
            {banner.title && (
              <span className="shop-banner-text">
                <strong>{banner.title}</strong>
                {banner.text && <span>{banner.text}</span>}
              </span>
            )}
            <img
              src={banner.image.url}
              width={banner.image.width}
              height={banner.image.height}
              alt={banner.title ? "" : banner.alt}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "auto"}
            />
          </Link>
        ))}
      </div>
      {banners.length > 1 && (
        <div className="absolute bottom-3 right-3 flex items-center rounded-full bg-background/95 text-foreground shadow-sm">
          <Button
            variant="ghost"
            size="icon"
            aria-label={text.previousBanner}
            onClick={() => step(-1)}
          >
            <ChevronLeftIcon />
          </Button>
          <span aria-live="polite" className="text-caption tabular-nums">
            {current + 1} / {banners.length}
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label={text.nextBanner}
            onClick={() => step(1)}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      )}
    </section>
  );
}
