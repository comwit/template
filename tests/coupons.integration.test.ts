import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { v7 as uuid } from "uuid";
import type { Database } from "@/server/db";
import * as schema from "@/server/db/schema";
import {
  emptyProductDetail,
  freshCoupon,
  quoteCoupon,
  refundAmount,
  type CouponInput,
} from "@/lib/commerce";
import type { TossPayment } from "@/server/payments";
import { addCustomer, openTestDb } from "./content-support";

const context = vi.hoisted(() => ({ db: null as Database | null }));
vi.mock("@/server/db", () => ({ getDb: async () => context.db! }));
vi.mock("@/server/config", () => ({
  config: {
    SHOP_NAME: "Test shop",
    SHOP_SHIPPING_FEE: "3000",
    SHOP_FREE_SHIPPING_THRESHOLD: "50000",
    STOCK_RESERVATION_MINUTES: "30",
    PAYMENT_MODE: "test",
    TOSS_CLIENT_KEY: "test_gck_fixture_only",
    TOSS_SECRET_KEY: "test_gsk_fixture_only",
    TOSS_MID: "test-merchant",
    APP_URL: "http://localhost:3000",
  },
}));
import {
  presentNotification,
  presentOrderDetail,
} from "@/server/commerce/presenters";
import {
  catalogRepository as catalog,
  couponRepository as coupons,
  notificationRepository as notifications,
  operationsRepository as operations,
  orderRepository as orders,
  paymentRepository as payments,
} from "@/server/repository";
import { toss } from "@/server/payments";

let close: () => void;
let customer: { id: string; email: string };
let other: { id: string; email: string };
/** 바지 40,000원, 니트 15,000원. */
let pants: { productId: string; skuId: string };
let knit: { productId: string; skuId: string };
const address = {
  name: "손님",
  phone: "01000000000",
  postalCode: "12345",
  address: "주소",
  detail: "",
  memo: "",
};
const HOUR = 60 * 60_000;

async function addProduct(slug: string, price: number) {
  const productId = await catalog.save(
    {
      name: slug,
      slug,
      categoryId: null,
      description: "",
      status: "active",
      images: [],
      detail: emptyProductDetail(),
      skus: [{ code: slug, options: [], price, active: true }],
    },
    "admin",
  );
  const skuId = (await catalog.findById(productId)).skus[0].id;
  await catalog.adjustStock(
    { skuId, quantity: 50, reason: "입고", requestKey: uuid() },
    "admin",
  );
  return { productId, skuId };
}
const addCoupon = (change: Partial<CouponInput>) =>
  coupons.save(
    {
      ...freshCoupon(),
      code: "C-" + uuid().slice(-12).toUpperCase(),
      name: "쿠폰",
      value: 5000,
      ...change,
    },
    "admin",
  );
/** 쿠폰을 만들고 손님이 받는다. */
const claimed = async (change: Partial<CouponInput>) =>
  coupons.claim({ couponId: await addCoupon(change) }, customer.id);
const order = (
  items: { skuId: string; quantity: number }[],
  couponClaimId?: string,
  extra: { requestKey?: string; expectedTotal?: number } = {},
) =>
  orders.create(
    { items, address, couponClaimId, requestKey: uuid(), ...extra },
    customer,
  );
const claimRow = async (id: string) =>
  (
    await context
      .db!.select()
      .from(schema.couponClaims)
      .where(eq(schema.couponClaims.id, id))
  )[0];
async function pay(created: Awaited<ReturnType<typeof orders.create>>) {
  const data: TossPayment = {
    paymentKey: `payment-${created.id}`,
    orderId: created.number,
    mId: "test-merchant",
    currency: "KRW",
    status: "DONE",
    totalAmount: created.total,
    balanceAmount: created.total,
    method: "카드",
    approvedAt: new Date().toISOString(),
    receipt: null,
    cancels: [],
  };
  vi.spyOn(toss, "confirm").mockResolvedValue(data);
  vi.spyOn(toss, "find").mockImplementation(async () => structuredClone(data));
  vi.spyOn(toss, "cancel").mockImplementation(async (_key, amount, reason) => {
    data.balanceAmount -= amount;
    data.status = data.balanceAmount ? "PARTIAL_CANCELED" : "CANCELED";
    data.cancels!.push({
      transactionKey: uuid(),
      cancelReason: reason,
      cancelAmount: amount,
      cancelStatus: "DONE",
      canceledAt: new Date().toISOString(),
    });
    return structuredClone(data);
  });
  await payments.confirm(
    {
      orderId: created.number,
      paymentKey: data.paymentKey,
      amount: created.total,
    },
    customer.id,
  );
  return data;
}
async function refund(
  orderId: string,
  lines: [string, number][],
  refundShipping = false,
) {
  const detail = await orders.findById(orderId);
  await payments.requestRefund(
    {
      orderId,
      requestKey: uuid(),
      items: lines.map(([skuId, quantity]) => ({
        orderItemId: detail.items.find((item) => item.skuId === skuId)!.id,
        quantity,
      })),
      refundShipping,
      restock: true,
      reason: "반품 확인",
    },
    "admin",
  );
  return (await orders.findById(orderId)).refunds[0].amount;
}

beforeEach(async () => {
  // 외부로 나가는 요청이 하나라도 있으면 실패하게 막는다.
  vi.stubGlobal("fetch", async () => {
    throw new Error("테스트에서 외부로 요청했습니다.");
  });
  const opened = await openTestDb();
  context.db = opened.db;
  close = opened.close;
  customer = await addCustomer(opened.db);
  other = await addCustomer(opened.db);
  pants = await addProduct("pants", 40000);
  knit = await addProduct("knit", 15000);
});
afterEach(() => {
  vi.unstubAllGlobals();
  close();
});

describe("할인 계산", () => {
  const terms = {
    type: "percent" as const,
    value: 10,
    minAmount: 0,
    maxDiscount: null,
    productIds: [],
  };
  const line = (productId: string, unitPrice: number, quantity = 1) => ({
    productId,
    unitPrice,
    quantity,
  });
  it("비율은 원 단위로 내리고 남는 원을 마지막 줄에 준다", () => {
    const quote = quoteCoupon(terms, [
      line("a", 3333),
      line("b", 3333),
      line("c", 3333),
    ]);
    expect(quote).toEqual({
      discount: 999,
      lines: [333, 333, 333],
      reason: null,
    });
    expect(
      quoteCoupon({ ...terms, type: "fixed", value: 1000 }, [
        line("a", 5000),
        line("b", 5000),
        line("c", 5000),
      ]).lines,
    ).toEqual([333, 333, 334]);
  });
  it("최대 할인에서 자르고 대상 상품의 할인 전 합계로 최소 금액을 본다", () => {
    const limited = {
      ...terms,
      value: 50,
      maxDiscount: 4000,
      productIds: ["a"],
    };
    expect(
      quoteCoupon(limited, [line("a", 10000), line("b", 90000)]),
    ).toMatchObject({ discount: 4000, lines: [4000, 0] });
    expect(
      quoteCoupon({ ...limited, minAmount: 10001 }, [
        line("a", 10000),
        line("b", 90000),
      ]).reason,
    ).toBe("1원 더 담으면 쓸 수 있어요.");
    expect(quoteCoupon(limited, [line("b", 90000)]).reason).toContain(
      "쓸 수 없어요",
    );
  });
  it("줄 금액을 넘겨 나누지 않고, 낼 돈이 없는 주문은 거절한다", () => {
    const lines = [line("a", 10000), line("b", 10000), line("c", 100)];
    const quote = quoteCoupon({ ...terms, type: "fixed", value: 20099 }, lines);
    expect(quote.lines.reduce((sum, value) => sum + value, 0)).toBe(20099);
    quote.lines.forEach((value, index) =>
      expect(value).toBeLessThanOrEqual(lines[index].unitPrice),
    );
    const all = { ...terms, value: 100 };
    expect(quoteCoupon(all, [line("a", 10000)]).reason).toContain("남지 않아");
    expect(quoteCoupon(all, [line("a", 10000)], 3000).discount).toBe(10000);
  });
  it("수량을 나눠 환불해도 합이 낸 돈과 같다", () => {
    const paid = { unitPrice: 10000, quantity: 3, discount: 1000 };
    const first = refundAmount(
      { ...paid, refundedQuantity: 0, refundedAmount: 0 },
      1,
    );
    const second = refundAmount(
      { ...paid, refundedQuantity: 1, refundedAmount: first },
      1,
    );
    const third = refundAmount(
      { ...paid, refundedQuantity: 2, refundedAmount: first + second },
      1,
    );
    expect([first, second, third]).toEqual([9666, 9666, 9668]);
    // 할인이 없는 옛 주문은 전과 같다.
    expect(
      refundAmount(
        {
          unitPrice: 9990,
          quantity: 3,
          discount: 0,
          refundedQuantity: 0,
          refundedAmount: 0,
        },
        2,
      ),
    ).toBe(19980);
  });
});

describe("쿠폰 받기", () => {
  it("한 사람 몇 장과 전체 장수를 넘기지 않는다", async () => {
    const id = await addCoupon({ issueLimit: 1 });
    const results = await Promise.allSettled([
      coupons.claim({ couponId: id }, customer.id),
      coupons.claim({ couponId: id }, other.id),
    ]);
    expect(results.filter((item) => item.status === "fulfilled")).toHaveLength(
      1,
    );
    const twice = await addCoupon({ perCustomerLimit: 2 });
    await coupons.claim({ couponId: twice }, customer.id);
    await coupons.claim({ couponId: twice }, customer.id);
    await expect(
      coupons.claim({ couponId: twice }, customer.id),
    ).rejects.toThrow("이미 받은");
    expect((await coupons.findById(twice)).issuedCount).toBe(2);
  });
  it("코드로도 같은 한 장을 받고, 기간 밖이거나 멈춘 쿠폰은 막는다", async () => {
    await addCoupon({ code: "HELLO" });
    await coupons.claim({ code: "HELLO" }, customer.id);
    await expect(coupons.claim({ code: "HELLO" }, customer.id)).rejects.toThrow(
      "이미 받은",
    );
    const blocked: [Partial<CouponInput>, string][] = [
      [{ startsAt: Date.now() + HOUR }, "아직"],
      [{ endsAt: Date.now() - 1000 }, "끝난"],
      [{ active: false }, "쓸 수 없는"],
    ];
    for (const [change, message] of blocked) {
      const id = await addCoupon(change);
      await expect(
        coupons.claim({ couponId: id }, customer.id),
      ).rejects.toThrow(message);
      expect(
        (await coupons.findOffers()).some((offer) => offer.coupon.id === id),
      ).toBe(false);
    }
  });
  it("이미 나눠 준 수보다 적게 줄이거나 지울 수 없다", async () => {
    const id = await addCoupon({ issueLimit: 5, perCustomerLimit: 2 });
    await coupons.claim({ couponId: id }, customer.id);
    await coupons.claim({ couponId: id }, customer.id);
    const saved = await coupons.findById(id);
    await expect(
      addCoupon({ id, code: saved.code, issueLimit: 1 }),
    ).rejects.toThrow("이미 2장");
    await expect(coupons.remove(id, "admin")).rejects.toThrow("멈춰주세요");
  });
});

describe("쿠폰을 쓴 주문", () => {
  it("할인을 뺀 상품 금액을 적고 줄마다 나눈다", async () => {
    const claim = await claimed({ value: 5000 });
    const created = await order(
      [
        { skuId: pants.skuId, quantity: 1 },
        { skuId: knit.skuId, quantity: 1 },
      ],
      claim,
    );
    // 55,000원이라 무료배송이다.
    expect(created).toMatchObject({
      subtotal: 50000,
      discount: 5000,
      shippingFee: 0,
      total: 50000,
      couponClaimId: claim,
    });
    const detail = await orders.findById(created.id, customer.id);
    expect(detail.items.map((item) => [item.unitPrice, item.discount])).toEqual(
      [
        [40000, 3636],
        [15000, 1364],
      ],
    );
    expect(presentOrderDetail(detail)).toMatchObject({
      subtotalLabel: "55,000원",
      discountLabel: "-5,000원",
      couponName: "쿠폰",
      totalLabel: "50,000원",
    });
    expect(await claimRow(claim)).toMatchObject({
      status: "held",
      orderId: created.id,
      discount: 5000,
    });
  });
  it("무료배송은 할인 전 금액으로 정한다", async () => {
    // 할인 전 55,000원, 할인 후 45,000원.
    const big = await claimed({ value: 10000 });
    const both = [
      { skuId: pants.skuId, quantity: 1 },
      { skuId: knit.skuId, quantity: 1 },
    ];
    expect(await order(both, big)).toMatchObject({
      shippingFee: 0,
      total: 45000,
    });
    const small = await claimed({ value: 5000 });
    expect(
      await order([{ skuId: pants.skuId, quantity: 1 }], small),
    ).toMatchObject({ shippingFee: 3000, total: 38000 });
  });
  it("최소 금액, 대상 상품, 기간, 남의 쿠폰, 바뀐 금액을 서버에서 막는다", async () => {
    const items = [{ skuId: knit.skuId, quantity: 1 }];
    await expect(
      order(items, await claimed({ minAmount: 15001 })),
    ).rejects.toThrow("1원 더 담으면");
    await expect(
      order(items, await claimed({ productIds: [pants.productId] })),
    ).rejects.toThrow("쓸 수 없어요");
    const id = await addCoupon({ endsAt: Date.now() + HOUR });
    const claim = await coupons.claim({ couponId: id }, customer.id);
    await context
      .db!.update(schema.coupons)
      .set({ endsAt: new Date(Date.now() - 1) })
      .where(eq(schema.coupons.id, id));
    await expect(order(items, claim)).rejects.toThrow("끝난");
    const theirs = await coupons.claim(
      { couponId: await addCoupon({}) },
      other.id,
    );
    await expect(order(items, theirs)).rejects.toThrow("찾을 수 없습니다");
    const mine = await claimed({ value: 1000 });
    await expect(order(items, mine, { expectedTotal: 18000 })).rejects.toThrow(
      "변경",
    );
    // 거절한 주문은 쿠폰도 재고도 잡지 않는다.
    expect((await claimRow(mine)).status).toBe("available");
    expect((await catalog.findById(knit.productId)).skus[0].reserved).toBe(0);
  });
  it("한 장을 두 주문에 쓰지 못하고, 같은 요청은 한 주문으로 돌려준다", async () => {
    const claim = await claimed({});
    const items = [{ skuId: pants.skuId, quantity: 1 }];
    const results = await Promise.allSettled([
      order(items, claim),
      order(items, claim),
    ]);
    expect(results.filter((item) => item.status === "fulfilled")).toHaveLength(
      1,
    );
    const again = await claimed({});
    const requestKey = uuid();
    const first = await order(items, again, { requestKey });
    expect((await order(items, again, { requestKey })).id).toBe(first.id);
    await expect(order(items, undefined, { requestKey })).rejects.toThrow(
      "요청키",
    );
  });
  it("취소, 만료, 결제 실패는 쿠폰을 돌려주고 승인하면 쓴 것이 된다", async () => {
    const claim = await claimed({});
    const items = [{ skuId: pants.skuId, quantity: 1 }];
    const free = { status: "available", orderId: null, discount: 0 };
    const cancelled = await order(items, claim);
    await orders.cancelUnpaid(cancelled.id, customer.id, customer.id);
    expect(await claimRow(claim)).toMatchObject(free);

    const expired = await order(items, claim);
    await context
      .db!.update(schema.orders)
      .set({ expiresAt: new Date(0) })
      .where(eq(schema.orders.id, expired.id));
    await orders.expirePending();
    expect(await claimRow(claim)).toMatchObject(free);

    const failed = await order(items, claim);
    const [payment] = await context
      .db!.update(schema.payments)
      .set({ paymentKey: "aborted" })
      .where(eq(schema.payments.orderId, failed.id))
      .returning();
    await payments.applyProvider(payment.id, {
      paymentKey: "aborted",
      orderId: failed.number,
      mId: "test-merchant",
      currency: "KRW",
      status: "ABORTED",
      totalAmount: failed.total,
      balanceAmount: failed.total,
      method: "카드",
      approvedAt: null,
      receipt: null,
      cancels: [],
    } as unknown as TossPayment);
    expect(await claimRow(claim)).toMatchObject(free);

    const paid = await order(items, claim);
    await pay(paid);
    expect(await claimRow(claim)).toMatchObject({
      status: "used",
      orderId: paid.id,
      discount: 5000,
    });
    await expect(order(items, claim)).rejects.toThrow("이미 쓴");
  });
});

describe("쿠폰을 쓴 주문의 환불", () => {
  it("줄에서 낸 금액만 나눠 돌려주고, 전부 환불해도 쿠폰은 돌려주지 않는다", async () => {
    const claim = await claimed({ value: 1000 });
    const created = await order([{ skuId: knit.skuId, quantity: 3 }], claim);
    // 45,000 - 1,000 + 3,000
    expect(created.total).toBe(47000);
    await pay(created);
    const first = await refund(created.id, [[knit.skuId, 1]]);
    expect(first).toBe(14666);
    const partly = presentOrderDetail(await orders.findById(created.id));
    expect(partly.items[0]).toMatchObject({
      refundedQuantity: 1,
      refundedAmount: 14666,
    });
    const rest = await refund(created.id, [[knit.skuId, 2]], true);
    expect(rest).toBe(44000 - 14666 + 3000);
    const done = await orders.findById(created.id);
    expect(done.paymentStatus).toBe("refunded");
    expect(done.payment!.refundedAmount).toBe(47000);
    expect((await claimRow(claim)).status).toBe("used");
  });
  it("대상이 아닌 줄은 할인 없이 그대로 돌려준다", async () => {
    const claim = await claimed({ value: 5000, productIds: [pants.productId] });
    const created = await order(
      [
        { skuId: pants.skuId, quantity: 1 },
        { skuId: knit.skuId, quantity: 1 },
      ],
      claim,
    );
    await pay(created);
    expect(await refund(created.id, [[knit.skuId, 1]])).toBe(15000);
    expect(await refund(created.id, [[pants.skuId, 1]])).toBe(35000);
  });
  it("전부 할인받아 돌려줄 금액이 없는 줄은 이유를 알리고 막는다", async () => {
    const claim = await claimed({ value: 15000 });
    const created = await order([{ skuId: knit.skuId, quantity: 1 }], claim);
    expect(created).toMatchObject({ subtotal: 0, total: 3000 });
    await pay(created);
    await expect(refund(created.id, [[knit.skuId, 1]])).rejects.toThrow(
      "돌려줄 금액이 없는",
    );
    expect(await refund(created.id, [], true)).toBe(3000);
  });
});

describe("합계와 알림", () => {
  it("매출과 문자는 실제로 낸 금액을 쓴다", async () => {
    const created = await order(
      [{ skuId: pants.skuId, quantity: 1 }],
      await claimed({ value: 5000 }),
    );
    await pay(created);
    await refund(created.id, [[pants.skuId, 1]]);
    expect(await operations.dashboard()).toMatchObject({
      gross: 38000,
      refunded: 35000,
    });
    const sent = (
      await notifications.findAll(
        { search: "", status: "" },
        { page: 1, limit: 20 },
      )
    ).items.map((row) => presentNotification(row).preview);
    expect(sent.some((text) => text.includes("38,000원 결제"))).toBe(true);
    expect(sent.some((text) => text.includes("누적 35,000원 환불"))).toBe(true);
  });
  it("쿠폰 없이 만든 주문은 전과 같은 값을 갖는다", async () => {
    const created = await order([{ skuId: pants.skuId, quantity: 1 }]);
    expect(created).toMatchObject({
      subtotal: 40000,
      discount: 0,
      couponClaimId: null,
      shippingFee: 3000,
      total: 43000,
    });
    expect(presentOrderDetail(await orders.findById(created.id))).toMatchObject(
      { subtotalLabel: "40,000원", discount: 0, couponName: null },
    );
  });
});
