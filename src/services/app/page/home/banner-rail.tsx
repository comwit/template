"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@comwit/ui/icons";
import { Button } from "@/lib/components/ui/button";
import type { BannerView } from "@/lib/course";

/** 넘기는 배너. 관리자 배너 화면에서 사진, 문구, 바탕색, 순서를 고친다. */
export function BannerRail({ banners }: { banners: BannerView[] }) {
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
    <section aria-label="배너" className="relative">
      <div
        className="course-banners"
        ref={rail}
        onScroll={(event) => {
          const el = event.currentTarget;
          if (el.clientWidth)
            setIndex(Math.max(0, Math.round(el.scrollLeft / el.clientWidth)));
        }}
      >
        {banners.map((banner, i) => {
          const body = (
            <>
              {banner.headline && (
                <span className="course-banner-text">
                  <strong>{banner.headline}</strong>
                  {banner.text && <span>{banner.text}</span>}
                </span>
              )}
              <img
                src={banner.image.url}
                width={banner.image.width}
                height={banner.image.height}
                alt={banner.headline ? "" : banner.title}
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
              />
            </>
          );
          const props = {
            className: "course-banner",
            "data-titled": banner.headline ? true : undefined,
            style: { background: banner.color || undefined },
          };
          return banner.linkUrl ? (
            <Link key={banner.id} href={banner.linkUrl} {...props}>
              {body}
            </Link>
          ) : (
            <div key={banner.id} {...props}>
              {body}
            </div>
          );
        })}
      </div>
      {banners.length > 1 && (
        <div className="absolute bottom-3 right-3 flex items-center rounded-full bg-background/95 text-foreground shadow-sm">
          <Button
            variant="ghost"
            size="icon"
            aria-label="이전 배너"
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
            aria-label="다음 배너"
            onClick={() => step(1)}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      )}
    </section>
  );
}
