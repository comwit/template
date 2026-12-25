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
import { couponClaims, coupons } from "@/server/db/schema";
import {
  quoteCoupon,
  type CouponInput,
  type CouponTerms,
  type ListFilter,
} from "@/lib/commerce";
import { phaseOf } from "@/lib/content";
import { atomic, type AddStatement } from "./atomic";
import {
  audit,
  ensure,
  offset,
  paginate,
  stamp,
  updated,
  type Executor,
} from "./commerce-support";
import { uuid } from "./id";
import type { PageRequest } from "./types";

type Coupon = typeof coupons.$inferSelect;
export const couponTerms = (coupon: Coupon): CouponTerms => ({
  type: coupon.type,
  value: coupon.value,
  minAmount: coupon.minAmount,
  maxDiscount: coupon.maxDiscount,
  productIds: JSON.parse(coupon.productIds),
});
export const couponPhase = (coupon: Coupon, now = Date.now()) =>
  phaseOf(
    {
      startsAt: coupon.startsAt?.getTime() ?? null,
      endsAt: coupon.endsAt?.getTime() ?? null,
    },
    now,
  );
const open = (now: Date) =>
  and(
    isNull(coupons.deletedAt),
    eq(coupons.active, true),
    or(isNull(coupons.startsAt), lte(coupons.startsAt, now)),
    or(isNull(coupons.endsAt), gt(coupons.endsAt, now)),
  );

/** 관리자 목록. */
export async function findAll(filter: ListFilter, pageable: PageRequest) {
  const db = await getDb();
  const now = new Date();
  const states = {
    open: open(now),
    scheduled: and(eq(coupons.active, true), gt(coupons.startsAt, now)),
    ended: and(eq(coupons.active, true), lte(coupons.endsAt, now)),
    stopped: eq(coupons.active, false),
  };
  const where = and(
    isNull(coupons.deletedAt),
    states[filter.status as keyof typeof states],
    filter.search
      ? or(
          like(coupons.name, `%${filter.search}%`),
          like(coupons.code, `%${filter.search}%`),
        )
      : undefined,
  );
  const rows = await db
    .select()
    .from(coupons)
    .where(where)
    .orderBy(desc(coupons.createdAt), desc(coupons.id))
    .limit(pageable.limit)
    .offset(offset(pageable));
  const [total] = await db
    .select({ value: count() })
    .from(coupons)
    .where(where);
  return paginate(rows, total.value, pageable);
}
export async function findById(id: string) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(coupons)
    .where(and(eq(coupons.id, id), isNull(coupons.deletedAt)));
  ensure(row, "쿠폰을 찾을 수 없습니다.", "NOT_FOUND");
  return row;
}
export async function save(input: CouponInput, actorId: string) {
  return atomic(async (tx, add) => {
    const id = input.id ?? uuid();
    if (input.id) {
      const [existing] = await tx
        .select()
        .from(coupons)
        .where(and(eq(coupons.id, id), isNull(coupons.deletedAt)));
      ensure(existing, "쿠폰을 찾을 수 없습니다.", "NOT_FOUND");
      ensure(
        input.issueLimit === null || input.issueLimit >= existing.issuedCount,
        `이미 ${existing.issuedCount}장을 나눠 줬습니다. 발급 수를 그보다 크게 적어주세요.`,
      );
    }
    const [duplicate] = await tx
      .select({ id: coupons.id })
      .from(coupons)
      .where(eq(coupons.code, input.code));
    ensure(
      !duplicate || duplicate.id === id,
      "이미 사용 중인 쿠폰 코드입니다.",
    );
    const data = {
      code: input.code,
      name: input.name,
      type: input.type,
      value: input.value,
      minAmount: input.minAmount,
      maxDiscount: input.type === "percent" ? input.maxDiscount : null,
      productIds: JSON.stringify([...new Set(input.productIds)]),
      startsAt: input.startsAt === null ? null : new Date(input.startsAt),
      endsAt: input.endsAt === null ? null : new Date(input.endsAt),
      issueLimit: input.issueLimit,
      perCustomerLimit: input.perCustomerLimit,
      active: input.active,
      ...updated(),
    };
    add(
      input.id
        ? tx.update(coupons).set(data).where(eq(coupons.id, id))
        : tx.insert(coupons).values({ id, ...stamp(), ...data }),
    );
    add(audit(tx, actorId, "coupon.saved", id));
    return id;
  });
}
export async function remove(id: string, actorId: string) {
  await atomic(async (tx, add) => {
    const [coupon] = await tx.select().from(coupons).where(eq(coupons.id, id));
    ensure(coupon, "쿠폰을 찾을 수 없습니다.", "NOT_FOUND");
    ensure(
      !coupon.issuedCount,
      "이미 받은 손님이 있는 쿠폰은 지우는 대신 사용을 멈춰주세요.",
    );
    add(
      tx
        .update(coupons)
        .set({ deletedAt: new Date(), active: false, ...updated() })
        .where(eq(coupons.id, id)),
    );
    add(audit(tx, actorId, "coupon.removed", id));
  });
}

/** 지금 받을 수 있는 기간의 쿠폰과, 이 손님이 이미 받은 수. */
export async function findOffers(customerId?: string, couponId?: string) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(coupons)
    .where(
      and(open(new Date()), couponId ? eq(coupons.id, couponId) : undefined),
    )
    .orderBy(desc(coupons.createdAt), desc(coupons.id))
    .limit(50);
  const mine =
    customerId && rows.length
      ? await db
          .select({ couponId: couponClaims.couponId, value: count() })
          .from(couponClaims)
          .where(
            and(
              eq(couponClaims.customerId, customerId),
              isNull(couponClaims.deletedAt),
            ),
          )
          .groupBy(couponClaims.couponId)
      : [];
  return rows.map((coupon) => ({
    coupon,
    claimed: mine.find((row) => row.couponId === coupon.id)?.value ?? 0,
  }));
}
/** 단추(쿠폰 id)와 코드 입력이 같은 길로 한 장을 받는다. */
export async function claim(
  target: { couponId: string } | { code: string },
  customerId: string,
) {
  return atomic(async (tx, add) => {
    const [coupon] = await tx
      .select()
      .from(coupons)
      .where(
        and(
          isNull(coupons.deletedAt),
          "code" in target
            ? eq(coupons.code, target.code)
            : eq(coupons.id, target.couponId),
        ),
      );
    ensure(coupon?.active, "쓸 수 없는 쿠폰입니다.");
    const phase = couponPhase(coupon);
    ensure(phase !== "scheduled", "아직 시작하지 않은 쿠폰입니다.");
    ensure(phase !== "ended", "기간이 끝난 쿠폰입니다.");
    const [mine] = await tx
      .select({ value: count() })
      .from(couponClaims)
      .where(
        and(
          eq(couponClaims.couponId, coupon.id),
          eq(couponClaims.customerId, customerId),
          isNull(couponClaims.deletedAt),
        ),
      );
    ensure(mine.value < coupon.perCustomerLimit, "이미 받은 쿠폰입니다.");
    ensure(
      coupon.issueLimit === null || coupon.issuedCount < coupon.issueLimit,
      "준비한 쿠폰이 모두 나갔습니다.",
    );
    const id = uuid();
    add(
      tx
        .insert(couponClaims)
        .values({ id, couponId: coupon.id, customerId, ...stamp() }),
    );
    add(
      tx
        .update(coupons)
        .set({ issuedCount: sql`${coupons.issuedCount} + 1`, ...updated() })
        .where(eq(coupons.id, coupon.id)),
    );
    return id;
  });
}
export async function findClaims(customerId: string) {
  const db = await getDb();
  return db
    .select({ claim: couponClaims, coupon: coupons })
    .from(couponClaims)
    .innerJoin(coupons, eq(coupons.id, couponClaims.couponId))
    .where(
      and(
        eq(couponClaims.customerId, customerId),
        isNull(couponClaims.deletedAt),
      ),
    )
    .orderBy(desc(couponClaims.createdAt), desc(couponClaims.id))
    .limit(100);
}
export async function findClaimName(claimId: string) {
  const db = await getDb();
  const [row] = await db
    .select({ name: coupons.name })
    .from(couponClaims)
    .innerJoin(coupons, eq(coupons.id, couponClaims.couponId))
    .where(eq(couponClaims.id, claimId));
  return row?.name ?? null;
}
/** 받은 쿠폰을 지금 쓸 수 없는 이유. 쓸 수 있으면 null. */
export function claimProblem(
  {
    claim,
    coupon,
  }: { claim: typeof couponClaims.$inferSelect; coupon: Coupon },
  now = Date.now(),
): string | null {
  if (claim.status === "used") return "이미 쓴 쿠폰입니다.";
  if (claim.status === "held") return "결제 중인 주문에 쓴 쿠폰입니다.";
  if (!coupon.active || coupon.deletedAt) return "사용을 멈춘 쿠폰입니다.";
  const phase = couponPhase(coupon, now);
  return phase === "ended"
    ? "기간이 끝난 쿠폰입니다."
    : phase === "scheduled"
      ? "아직 시작하지 않은 쿠폰입니다."
      : null;
}

type OrderLine = { productId: string; unitPrice: number; quantity: number };
/** 주문에 쓸 할인을 다시 계산한다. 화면이 보낸 할인 금액은 받지 않는다. */
export async function quoteClaim(
  tx: Executor,
  claimId: string,
  customerId: string,
  lines: OrderLine[],
  shippingFee: number,
) {
  const [row] = await tx
    .select({ claim: couponClaims, coupon: coupons })
    .from(couponClaims)
    .innerJoin(coupons, eq(coupons.id, couponClaims.couponId))
    .where(
      and(
        eq(couponClaims.id, claimId),
        eq(couponClaims.customerId, customerId),
        isNull(couponClaims.deletedAt),
      ),
    );
  ensure(row, "쿠폰을 찾을 수 없습니다.");
  const problem = claimProblem(row);
  ensure(!problem, problem ?? "", "COUPON_UNAVAILABLE");
  const quote = quoteCoupon(couponTerms(row.coupon), lines, shippingFee);
  ensure(!quote.reason, quote.reason ?? "", "COUPON_UNAVAILABLE");
  return quote;
}
/** 주문을 만드는 배치에서 쿠폰을 잡아 둔다. */
export function holdClaim(
  tx: Executor,
  add: AddStatement,
  claimId: string,
  orderId: string,
  discount: number,
) {
  add(
    tx
      .update(couponClaims)
      .set({ status: "held", orderId, discount, ...updated() })
      .where(eq(couponClaims.id, claimId)),
  );
}
/** 결제를 승인하는 배치에서 쓴 것으로 바꾼다. 그 뒤에는 환불해도 되돌리지 않는다. */
export function consumeClaim(tx: Executor, add: AddStatement, orderId: string) {
  add(
    tx
      .update(couponClaims)
      .set({ status: "used", usedAt: new Date(), ...updated() })
      .where(
        and(eq(couponClaims.orderId, orderId), eq(couponClaims.status, "held")),
      ),
  );
}
/** 결제하지 않고 끝난 주문(취소, 만료, 결제 실패)의 쿠폰을 돌려준다. */
export function releaseClaim(tx: Executor, add: AddStatement, orderId: string) {
  add(
    tx
      .update(couponClaims)
      .set({ status: "available", orderId: null, discount: 0, ...updated() })
      .where(
        and(eq(couponClaims.orderId, orderId), eq(couponClaims.status, "held")),
      ),
  );
}
