"use client";
import Link from "next/link";
import type { ArticleCard, EventCard } from "@/lib/content";

export function EventCards({ events }: { events: EventCard[] }) {
  return (
    <ul className="shop-stories">
      {events.map((event) => (
        <li key={event.slug} data-ended={event.phase === "ended" || undefined}>
          <Link href={"/events/" + event.slug}>
            <div>
              <img
                src={event.image.url}
                width={event.image.width}
                height={event.image.height}
                alt=""
                loading="lazy"
              />
              {event.phase === "ended" && <b>{event.phaseLabel}</b>}
            </div>
            <h3>{event.title}</h3>
            {event.summary && <p>{event.summary}</p>}
            <small>{event.periodLabel}</small>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ArticleCards({ articles }: { articles: ArticleCard[] }) {
  return (
    <ul className="shop-stories" data-small>
      {articles.map((article) => (
        <li key={article.slug}>
          <Link href={"/magazine/" + article.slug}>
            <div>
              <img
                src={article.image.url}
                width={article.image.width}
                height={article.image.height}
                alt=""
                loading="lazy"
              />
            </div>
            <h3>{article.title}</h3>
            {article.summary && <p>{article.summary}</p>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
