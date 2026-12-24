import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { id, timestamps } from "./shared-schema";

// ── 공지·배너 ────────────────────────────────────────────────────
export const notices = sqliteTable(
  "notices",
  {
    id: id(),
    title: text("title").notNull(),
    /** TipTap HTML */
    content: text("content").notNull().default(""),
    pinned: integer("pinned", { mode: "boolean" }).notNull().default(false),
    status: text("status", { enum: ["draft", "published"] })
      .notNull()
      .default("draft"),
    publishedAt: integer("published_at", { mode: "timestamp_ms" }),
    ...timestamps(),
  },
  (t) => [index("notices_list_idx").on(t.deletedAt, t.status, t.pinned, t.publishedAt)],
);

export const banners = sqliteTable(
  "banners",
  {
    id: id(),
    title: text("title").notNull(),
    image: text("image").notNull(),
    linkUrl: text("link_url").notNull().default(""),
    /** 사진 위에 얹는 문구. 제목을 비우면 사진만 나온다(글자가 들어간 사진). */
    headline: text("headline").notNull().default(""),
    text: text("text").notNull().default(""),
    /** 사진 배경색(#rrggbb). 문구 자리의 바탕을 여기에 맞춘다. */
    color: text("color").notNull().default(""),
    position: integer("position").notNull().default(0),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    startsAt: integer("starts_at", { mode: "timestamp_ms" }),
    endsAt: integer("ends_at", { mode: "timestamp_ms" }),
    ...timestamps(),
  },
  (t) => [index("banners_list_idx").on(t.deletedAt, t.active, t.position)],
);
