import "server-only";
import {
  and,
  avg,
  count,
  desc,
  eq,
  inArray,
  isNull,
  like,
  or,
  sql,
} from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  appAuthUser,
  orderItems,
  orders,
  reviews,
  skus,
} from "@/server/db/schema";
import {
  reviewRange,
  type ReviewFilter,
  type ReviewInput,
} from "@/lib/content";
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
  type Executor,
} from "./commerce-support";
import { uuid } from "./id";
import type { PageRequest } from "./types";

/** 결제했고, 배송을 시작했고, 전부 환불하지 않은 줄만 리뷰를 쓴다. */
const reviewable = and(
  inArray(orders.paymentStatus, ["paid", "partially_refunded"]),
  inArray(orders.fulfillmentStatus, ["shipped", "delivered"]),
  sql`${orderItems.refundedQuantity} < ${orderItems.quantity}`,
);

const columns = {
  review: reviews,
  productName: orderItems.productName,
  options: orderItems.options,
  author: appAuthUser.name,
};
async function list(
  where: ReturnType<typeof and>,
  pageable: PageRequest,
  featuredFirst = false,
) {
  const db = await getDb();
  const rows = await db
    .select(columns)
    .from(reviews)
    .innerJoin(orderItems, eq(orderItems.id, reviews.orderItemId))
    .innerJoin(appAuthUser, eq(appAuthUser.id, reviews.customerId))
    .where(where)
    .orderBy(
      ...(featuredFirst ? [desc(reviews.featured)] : []),
      desc(reviews.createdAt),
      desc(reviews.id),
    )
    .limit(pageable.limit)
    .offset(offset(pageable));
  const [total] = await db
    .select({ value: count() })
    .from(reviews)
    .innerJoin(orderItems, eq(orderItems.id, reviews.orderItemId))
    .where(where);
  return paginate(rows, total.value, pageable);
}

/** 업종 항목으로 거르기. 구간이 있는 항목은 숫자로, 나머지는 같은 값으로 찾는다. */
function matches({ photoOnly, field, value }: ReviewFilter) {
  const range = reviewRange(field, value);
  const item = sql`SELECT 1 FROM json_each(${reviews.attributes}) WHERE json_extract(json_each.value, '$.name') = ${field}`;
  return and(
    photoOnly ? sql`json_array_length(${reviews.images}) > 0` : undefined,
    !field || !value
      ? undefined
      : range
        ? sql`EXISTS (${item} AND CAST(json_extract(json_each.value, '$.value') AS REAL) BETWEEN ${range.min} AND ${range.max})`
        : sql`EXISTS (${item} AND json_extract(json_each.value, '$.value') = ${value})`,
  );
}
const shown = and(isNull(reviews.deletedAt), eq(reviews.status, "visible"));

export const findByProduct = (
  productId: string,
  filter: ReviewFilter,
  pageable: PageRequest,
) =>
  list(
    and(eq(reviews.productId, productId), shown, matches(filter)),
    pageable,
    true,
  );
export async function summary(productId: string) {
  const db = await getDb();
  const [row] = await db
    .select({
      total: count(),
      average: avg(reviews.rating),
      photos: sql<number>`COALESCE(SUM(json_array_length(${reviews.images}) > 0), 0)`,
    })
    .from(reviews)
    .where(and(eq(reviews.productId, productId), shown));
  return {
    total: row.total,
    average: Number(row.average ?? 0),
    photos: Number(row.photos),
  };
}
/** 홈에 거는 대표 리뷰. 관리자가 고른 것만 나온다. */
export const findFeatured = async (limit: number) =>
  (await list(and(shown, eq(reviews.featured, true)), { page: 1, limit }))
    .items;

/** 주문의 줄마다 리뷰를 쓸 수 있는지와 이미 쓴 리뷰. */
export async function findByOrder(orderId: string, customerId: string) {
  const db = await getDb();
  return db
    .select({
      orderItemId: orderItems.id,
      writable: sql<number>`CASE WHEN ${reviewable} THEN 1 ELSE 0 END`,
      review: reviews,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .leftJoin(
      reviews,
      and(eq(reviews.orderItemId, orderItems.id), isNull(reviews.deletedAt)),
    )
    .where(and(eq(orders.id, orderId), eq(orders.customerId, customerId)));
}
async function findLine(db: Executor, orderItemId: string, customerId: string) {
  const [line] = await db
    .select({ productId: skus.productId })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .innerJoin(skus, eq(skus.id, orderItems.skuId))
    .where(
      and(
        eq(orderItems.id, orderItemId),
        eq(orders.customerId, customerId),
        reviewable,
      ),
    );
  ensure(line, "상품을 보낸 뒤에 산 사람만 리뷰를 쓸 수 있습니다.");
  return line;
}
/** 사진을 올리기 전에 리뷰를 쓸 수 있는 손님인지 본다. */
export const ensureWritable = async (orderItemId: string, customerId: string) =>
  void (await findLine(await getDb(), orderItemId, customerId));
/** 새로 쓰거나 자기 리뷰를 고친다. 숨긴 리뷰를 고쳐도 숨긴 채로 둔다. */
export async function write(input: ReviewInput, customerId: string) {
  return atomic(async (tx, add) => {
    const line = await findLine(tx, input.orderItemId, customerId);
    await ensureUploaded(tx, input.images, customerId);
    const [mine] = await tx
      .select({ id: reviews.id })
      .from(reviews)
      .where(eq(reviews.orderItemId, input.orderItemId));
    const data = {
      rating: input.rating,
      content: input.content,
      images: JSON.stringify(input.images),
      attributes: JSON.stringify(input.attributes),
      deletedAt: null,
      ...updated(),
    };
    const id = mine?.id ?? uuid();
    add(
      mine
        ? tx.update(reviews).set(data).where(eq(reviews.id, id))
        : tx.insert(reviews).values({
            id,
            productId: line.productId,
            orderItemId: input.orderItemId,
            customerId,
            ...stamp(),
            ...data,
          }),
    );
    return id;
  });
}

/** 관리자 목록. */
export function findAll(filter: ListFilter, pageable: PageRequest) {
  const states = {
    visible: eq(reviews.status, "visible"),
    hidden: eq(reviews.status, "hidden"),
    featured: eq(reviews.featured, true),
    unanswered: isNull(reviews.adminReply),
  };
  return list(
    and(
      isNull(reviews.deletedAt),
      states[filter.status as keyof typeof states],
      filter.search
        ? or(
            like(reviews.content, `%${filter.search}%`),
            like(orderItems.productName, `%${filter.search}%`),
          )
        : undefined,
    ),
    pageable,
  );
}
/** 숨기기, 대표로 걸기, 답글. 보낸 것만 바꾼다. */
export async function manage(
  id: string,
  change: {
    status?: "visible" | "hidden";
    featured?: boolean;
    reply?: string;
  },
  actorId: string,
) {
  await atomic(async (tx, add) => {
    const [review] = await tx
      .select({ id: reviews.id })
      .from(reviews)
      .where(and(eq(reviews.id, id), isNull(reviews.deletedAt)));
    ensure(review, "리뷰를 찾을 수 없습니다.", "NOT_FOUND");
    add(
      tx
        .update(reviews)
        .set({
          ...(change.status ? { status: change.status } : {}),
          ...(change.featured === undefined
            ? {}
            : { featured: change.featured }),
          ...(change.reply === undefined
            ? {}
            : {
                adminReply: change.reply || null,
                adminRepliedAt: change.reply ? new Date() : null,
              }),
          ...updated(),
        })
        .where(eq(reviews.id, id)),
    );
    add(
      audit(tx, actorId, "review.managed", id, { fields: Object.keys(change) }),
    );
  });
}
