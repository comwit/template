import "server-only";
import {
  and,
  count,
  desc,
  eq,
  gt,
  isNull,
  like,
  lte,
  or,
  sql,
} from "drizzle-orm";
import { getDb } from "@/server/db";
import { coupons, events } from "@/server/db/schema";
import { blockImages, type EventInput } from "@/lib/content";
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

/** 공개했고 시작한 이벤트. 끝난 것도 들어간다. */
const visible = (now: Date) =>
  and(
    isNull(events.deletedAt),
    eq(events.status, "published"),
    or(isNull(events.startsAt), lte(events.startsAt, now)),
  );
const notEnded = (now: Date) =>
  or(isNull(events.endsAt), gt(events.endsAt, now));

/** 관리자 목록. */
export async function findAll(filter: ListFilter, pageable: PageRequest) {
  const db = await getDb();
  const now = new Date();
  const phases = {
    draft: eq(events.status, "draft"),
    scheduled: and(eq(events.status, "published"), gt(events.startsAt, now)),
    open: and(visible(now), notEnded(now)),
    ended: and(visible(now), lte(events.endsAt, now)),
  };
  const where = and(
    isNull(events.deletedAt),
    phases[filter.status as keyof typeof phases],
    filter.search ? like(events.title, `%${filter.search}%`) : undefined,
  );
  const rows = await db
    .select()
    .from(events)
    .where(where)
    .orderBy(desc(events.createdAt), desc(events.id))
    .limit(pageable.limit)
    .offset(offset(pageable));
  const [total] = await db.select({ value: count() }).from(events).where(where);
  return paginate(rows, total.value, pageable);
}
/** 손님 목록. 진행 중인 것이 먼저, 끝난 것이 나중이다. */
export async function findVisible(
  pageable: PageRequest,
  { openOnly = false } = {},
) {
  const db = await getDb();
  const now = new Date();
  const where = and(visible(now), openOnly ? notEnded(now) : undefined);
  const rows = await db
    .select()
    .from(events)
    .where(where)
    .orderBy(
      sql`CASE WHEN ${events.endsAt} IS NOT NULL AND ${events.endsAt} <= ${now.getTime()} THEN 1 ELSE 0 END`,
      // 시작을 비운 이벤트는 만든 때를 시작으로 본다.
      desc(sql`COALESCE(${events.startsAt}, ${events.createdAt})`),
      desc(events.id),
    )
    .limit(pageable.limit)
    .offset(offset(pageable));
  const [total] = await db.select({ value: count() }).from(events).where(where);
  return paginate(rows, total.value, pageable);
}
export async function findById(id: string) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(events)
    .where(and(eq(events.id, id), isNull(events.deletedAt)));
  ensure(row, "이벤트를 찾을 수 없습니다.", "NOT_FOUND");
  return row;
}
/** 초안과 아직 시작하지 않은 이벤트는 주소로 들어와도 없는 것으로 답한다. */
export async function findVisibleBySlug(slug: string) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(events)
    .where(and(eq(events.slug, slug), visible(new Date())));
  return row ?? null;
}
export async function save(input: EventInput, actorId: string) {
  return atomic(async (tx, add) => {
    const id = input.id ?? uuid();
    if (input.id) {
      const [existing] = await tx
        .select({ id: events.id })
        .from(events)
        .where(and(eq(events.id, id), isNull(events.deletedAt)));
      ensure(existing, "이벤트를 찾을 수 없습니다.", "NOT_FOUND");
    }
    const [duplicate] = await tx
      .select({ id: events.id })
      .from(events)
      .where(eq(events.slug, input.slug));
    ensure(
      !duplicate || duplicate.id === id,
      "이미 사용 중인 이벤트 주소입니다.",
    );
    if (input.couponId) {
      const [coupon] = await tx
        .select({ id: coupons.id })
        .from(coupons)
        .where(and(eq(coupons.id, input.couponId), isNull(coupons.deletedAt)));
      ensure(coupon, "유효한 쿠폰을 선택해주세요.");
    }
    await ensureUploaded(tx, [
      input.image,
      ...(input.mobileImage ? [input.mobileImage] : []),
      ...blockImages(input.body),
    ]);
    const data = {
      slug: input.slug,
      title: input.title,
      summary: input.summary,
      image: JSON.stringify(input.image),
      mobileImage: input.mobileImage && JSON.stringify(input.mobileImage),
      body: JSON.stringify(input.body),
      couponId: input.couponId,
      startsAt: input.startsAt === null ? null : new Date(input.startsAt),
      endsAt: input.endsAt === null ? null : new Date(input.endsAt),
      status: input.status,
      ...updated(),
    };
    add(
      input.id
        ? tx.update(events).set(data).where(eq(events.id, id))
        : tx.insert(events).values({ id, ...stamp(), ...data }),
    );
    add(audit(tx, actorId, "event.saved", id));
    return id;
  });
}
export async function remove(id: string, actorId: string) {
  await atomic(async (tx, add) => {
    add(
      tx
        .update(events)
        .set({ deletedAt: new Date(), ...updated() })
        .where(eq(events.id, id)),
    );
    add(audit(tx, actorId, "event.removed", id));
  });
}
