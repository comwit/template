import "server-only";
import { and, asc, count, eq, isNull, like, or } from "drizzle-orm";
import { getDb } from "@/server/db";
import { faqs } from "@/server/db/schema";
import type { FaqInput } from "@/lib/content";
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

export async function findAll(
  filter: ListFilter,
  pageable: PageRequest,
  publicOnly = false,
) {
  const db = await getDb();
  const status = publicOnly ? "published" : filter.status;
  const where = and(
    isNull(faqs.deletedAt),
    status ? eq(faqs.status, status as FaqInput["status"]) : undefined,
    filter.search
      ? or(
          like(faqs.question, `%${filter.search}%`),
          like(faqs.answer, `%${filter.search}%`),
        )
      : undefined,
  );
  const rows = await db
    .select()
    .from(faqs)
    .where(where)
    .orderBy(asc(faqs.position), asc(faqs.id))
    .limit(pageable.limit)
    .offset(offset(pageable));
  const [total] = await db.select({ value: count() }).from(faqs).where(where);
  return paginate(rows, total.value, pageable);
}
export async function save(input: FaqInput, actorId: string) {
  return atomic(async (tx, add) => {
    const id = input.id ?? uuid();
    if (input.id) {
      const [existing] = await tx
        .select({ id: faqs.id })
        .from(faqs)
        .where(and(eq(faqs.id, id), isNull(faqs.deletedAt)));
      ensure(existing, "질문을 찾을 수 없습니다.", "NOT_FOUND");
    }
    const data = {
      question: input.question,
      answer: input.answer,
      position: input.position,
      status: input.status,
      ...updated(),
    };
    add(
      input.id
        ? tx.update(faqs).set(data).where(eq(faqs.id, id))
        : tx.insert(faqs).values({ id, ...stamp(), ...data }),
    );
    add(audit(tx, actorId, "faq.saved", id));
    return id;
  });
}
export async function remove(id: string, actorId: string) {
  await atomic(async (tx, add) => {
    add(
      tx
        .update(faqs)
        .set({ deletedAt: new Date(), ...updated() })
        .where(eq(faqs.id, id)),
    );
    add(audit(tx, actorId, "faq.removed", id));
  });
}
