"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCatalog } from "@/services/app/state/catalog";

/** 머리글 위 한 줄. 여러 개면 차례로 바뀐다. 보여 줄 것이 없으면 자리도 없다. */
export function AnnouncementBar({ className = "" }: { className?: string }) {
  const items = useCatalog((s) => s.home.suspend()).data?.announcements ?? [];
  const count = items.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (count < 2 || paused) return;
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % count),
      4500,
    );
    return () => window.clearInterval(timer);
  }, [count, paused]);
  if (!count) return null;
  return (
    <aside
      className={"shop-strip " + className}
      aria-label="안내"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {items.map(({ text, href }, i) => {
        const shown = i === index % count;
        const props = {
          "data-shown": shown || undefined,
          "aria-hidden": !shown || undefined,
        };
        return href ? (
          <Link
            key={text + i}
            href={href}
            tabIndex={shown ? undefined : -1}
            {...props}
          >
            {text}
          </Link>
        ) : (
          <span key={text + i} {...props}>
            {text}
          </span>
        );
      })}
    </aside>
  );
}
