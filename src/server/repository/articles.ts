import "server-only";
import { and, count, desc, eq, gt, isNull, like, lte, or } from "drizzle-orm";
import { getDb } from "@/server/db";
import { articles } from "@/server/db/schema";
import { blockImages, type ArticleInput } from "@/lib/content";
import type { ListFilter } from "@/lib/commerce";
import { atomic } from "./atomic";
import {
  audit,
  ensure,
  offset,
  paginate,
  stamp,
  updated,
  ensureUploaded,
} from "./commerce-support";
import { uuid } from "./id";
import type { PageRequest } from "./types";

const visible = (now: Date) =>
  and(
    isNull(articles.deletedAt),
    eq(articles.status, "published"),
    lte(articles.publishedAt, now),
  );

/** 관리자 목록. */
export async function findAll(filter: ListFilter, pageable: PageRequest) {
  const db = await getDb();
  const now = new Date();
  const states = {
    draft: eq(articles.status, "draft"),
    scheduled: and(
      eq(articles.status, "published"),
      gt(articles.publishedAt, now),
    ),
    published: visible(now),
  };
  const where = and(
    isNull(articles.deletedAt),
    states[filter.status as keyof typeof states],
    filter.search
      ? or(
          like(articles.title, `%${filter.search}%`),
          like(articles.summary, `%${filter.search}%`),
        )
      : undefined,
  );
  const rows = await db
    .select()
    .from(articles)
    .where(where)
    .orderBy(desc(articles.createdAt), desc(articles.id))
    .limit(pageable.limit)
    .offset(offset(pageable));
  const [total] = await db
    .select({ value: count() })
    .from(articles)
    .where(where);
  return paginate(rows, total.value, pageable);
}
export async function findVisible(pageable: PageRequest) {
  const db = await getDb();
  const where = visible(new Date());
  const rows = await db
    .select()
    .from(articles)
    .where(where)
    .orderBy(desc(articles.publishedAt), desc(articles.id))
    .limit(pageable.limit)
    .offset(offset(pageable));
  const [total] = await db
    .select({ value: count() })
    .from(articles)
    .where(where);
  return paginate(rows, total.value, pageable);
}
export async function findById(id: string) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(articles)
    .where(and(eq(articles.id, id), isNull(articles.deletedAt)));
  ensure(row, "글을 찾을 수 없습니다.", "NOT_FOUND");
  return row;
}
export async function findVisibleBySlug(slug: string) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(articles)
    .where(and(eq(articles.slug, slug), visible(new Date())));
  return row ?? null;
}
export async function save(input: ArticleInput, actorId: string) {
  return atomic(async (tx, add) => {
    const id = input.id ?? uuid();
    if (input.id) {
      const [existing] = await tx
        .select({ id: articles.id })
        .from(articles)
        .where(and(eq(articles.id, id), isNull(articles.deletedAt)));
      ensure(existing, "글을 찾을 수 없습니다.", "NOT_FOUND");
    }
    const [duplicate] = await tx
      .select({ id: articles.id })
      .from(articles)
      .where(eq(articles.slug, input.slug));
    ensure(!duplicate || duplicate.id === id, "이미 사용 중인 글 주소입니다.");
    await ensureUploaded(tx, [input.image, ...blockImages(input.body)]);
    const data = {
      slug: input.slug,
      title: input.title,
      summary: input.summary,
      image: JSON.stringify(input.image),
      body: JSON.stringify(input.body),
      status: input.status,
      // 공개 시각을 비우고 공개하면 지금 공개한다.
      publishedAt:
        input.publishedAt !== null
          ? new Date(input.publishedAt)
          : input.status === "published"
            ? new Date()
            : null,
      ...updated(),
    };
    add(
      input.id
        ? tx.update(articles).set(data).where(eq(articles.id, id))
        : tx.insert(articles).values({ id, ...stamp(), ...data }),
    );
    add(audit(tx, actorId, "article.saved", id));
    return id;
  });
}
export async function remove(id: string, actorId: string) {
  await atomic(async (tx, add) => {
    add(
      tx
        .update(articles)
        .set({ deletedAt: new Date(), ...updated() })
        .where(eq(articles.id, id)),
    );
    add(audit(tx, actorId, "article.removed", id));
  });
}
