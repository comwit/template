import "server-only";
import { and, count, desc, eq, gt, isNull, like, lte } from "drizzle-orm";
import { getDb } from "@/server/db";
import { notices } from "@/server/db/schema";
import type { NoticeInput } from "@/lib/content";
import type { ListFilter } from "@/lib/commerce";
import { atomic } from "./atomic";
import {
  audit,
  ensure,
  offset,
  paginate,
  stamp,
  updated,
} from "./commerce-support";
import { uuid } from "./id";
import type { PageRequest } from "./types";

const visible = (now: Date) =>
  and(
    isNull(notices.deletedAt),
    eq(notices.status, "published"),
    lte(notices.publishedAt, now),
  );

export async function findAll(
  filter: ListFilter,
  pageable: PageRequest,
  publicOnly = false,
) {
  const db = await getDb();
  const now = new Date();
  const states = {
    draft: eq(notices.status, "draft"),
    scheduled: and(
      eq(notices.status, "published"),
      gt(notices.publishedAt, now),
    ),
    published: visible(now),
  };
  const where = publicOnly
    ? visible(now)
    : and(
        isNull(notices.deletedAt),
        states[filter.status as keyof typeof states],
        filter.search ? like(notices.title, `%${filter.search}%`) : undefined,
      );
  const rows = await db
    .select()
    .from(notices)
    .where(where)
    .orderBy(desc(notices.pinned), desc(notices.publishedAt), desc(notices.id))
    .limit(pageable.limit)
    .offset(offset(pageable));
  const [total] = await db
    .select({ value: count() })
    .from(notices)
    .where(where);
  return paginate(rows, total.value, pageable);
}
export async function findById(id: string) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(notices)
    .where(and(eq(notices.id, id), isNull(notices.deletedAt)));
  ensure(row, "공지를 찾을 수 없습니다.", "NOT_FOUND");
  return row;
}
export async function findVisibleById(id: string) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(notices)
    .where(and(eq(notices.id, id), visible(new Date())));
  return row ?? null;
}
export async function save(input: NoticeInput, actorId: string) {
  return atomic(async (tx, add) => {
    const id = input.id ?? uuid();
    if (input.id) {
      const [existing] = await tx
        .select({ id: notices.id })
        .from(notices)
        .where(and(eq(notices.id, id), isNull(notices.deletedAt)));
      ensure(existing, "공지를 찾을 수 없습니다.", "NOT_FOUND");
    }
    const data = {
      title: input.title,
      content: input.content,
      pinned: input.pinned,
      status: input.status,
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
        ? tx.update(notices).set(data).where(eq(notices.id, id))
        : tx.insert(notices).values({ id, ...stamp(), ...data }),
    );
    add(audit(tx, actorId, "notice.saved", id));
    return id;
  });
}
export async function remove(id: string, actorId: string) {
  await atomic(async (tx, add) => {
    add(
      tx
        .update(notices)
        .set({ deletedAt: new Date(), ...updated() })
        .where(eq(notices.id, id)),
    );
    add(audit(tx, actorId, "notice.removed", id));
  });
}
