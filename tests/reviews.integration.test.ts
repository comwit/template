import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { v7 as uuid } from "uuid";
import type { Database } from "@/server/db";
import * as schema from "@/server/db/schema";
import { emptyProductDetail } from "@/lib/commerce";
import { everyReview, type ReviewInput } from "@/lib/content";
import { addCustomer, addPhoto, openTestDb } from "./content-support";

const context = vi.hoisted(() => ({
  db: null as Database | null,
  customer: null as { id: string; email: string } | null,
}));
vi.mock("@/server/db", () => ({ getDb: async () => context.db! }));
vi.mock("@/server/config", () => ({
  config: {
    SHOP_NAME: "Test shop",
    COMWIT_STORAGE_PUBLIC_BASE_URL: "https://assets.invalid",
  },
}));
vi.mock("@/server/auth", () => ({
  requireAdmin: async () => ({ id: "admin" }),
  requireCustomer: async () => {
    if (!context.customer) throw new Error("로그인이 필요합니다.");
    return context.customer;
  },
}));
vi.mock("next/server", () => ({ after() {}, connection: async () => {} }));
// 리뷰 항목은 가게마다 다르다. 가게 설정과 상관없이 숫자 칸, 구간, 고르는 칸을 모두 본다.
vi.mock("@/lib/shop-info", async (load) => ({
  ...(await load<typeof import("@/lib/shop-info")>()),
  reviewFields: [
    {
      name: "키",
      unit: "cm",
      min: 140,
      max: 210,
      ranges: [
        { label: "162cm까지", min: 0, max: 162 },
        { label: "163–168cm", min: 163, max: 168 },
        { label: "169cm부터", min: 169, max: 300 },
      ],
    },
    { name: "핏", options: ["작아요", "잘 맞아요", "커요"] },
  ],
}));
import { adminReviews } from "@/services/admin/api/reviews";
import { reviews } from "@/services/app/api/reviews";
import { catalogRepository } from "@/server/repository";

const page = { page: 1, limit: 20 };
const everything = { search: "", status: "" };
let close: () => void;
let productId: string;
let skuId: string;

beforeEach(async () => {
  const opened = await openTestDb();
  context.db = opened.db;
  close = opened.close;
  context.customer = await addCustomer(opened.db, "김손님");
  productId = await catalogRepository.save(
    {
      name: "슬랙스",
      slug: "slacks",
      categoryId: null,
      description: "",
      status: "active",
      images: [],
      detail: emptyProductDetail(),
      skus: [
        {
          code: "S",
          options: [{ name: "사이즈", value: "M" }],
          price: 10000,
          active: true,
        },
      ],
    },
    "admin",
  );
  skuId = (await catalogRepository.findById(productId)).skus[0].id;
});
afterEach(() => close());

type Order = typeof schema.orders.$inferInsert;
/** 이 손님이 산 주문 한 줄. */
async function bought(change: Partial<Order> = {}, refundedQuantity = 0) {
  const now = new Date();
  const stamp = { createdAt: now, updatedAt: now };
  const orderId = uuid();
  const orderItemId = uuid();
  await context.db!.insert(schema.orders).values({
    id: orderId,
    number: orderId,
    customerId: context.customer!.id,
    requestKey: orderId,
    status: "confirmed",
    paymentStatus: "paid",
    fulfillmentStatus: "delivered",
    subtotal: 10000,
    shippingFee: 0,
    total: 10000,
    shippingAddress: "{}",
    customerEmail: "",
    expiresAt: now,
    ...stamp,
    ...change,
  });
  await context.db!.insert(schema.orderItems).values({
    id: orderItemId,
    orderId,
    skuId,
    productName: "슬랙스",
    skuCode: "S",
    options: JSON.stringify([{ name: "사이즈", value: "M" }]),
    unitPrice: 10000,
    quantity: 1,
    refundedQuantity,
    ...stamp,
  });
  return { orderId, orderItemId };
}
const review = (
  orderItemId: string,
  change: Partial<ReviewInput> = {},
): ReviewInput => ({
  orderItemId,
  rating: 5,
  content: "기장이 딱 맞아요",
  images: [],
  attributes: [{ name: "키", value: "165" }],
  ...change,
});

it("결제하고 받은 손님만, 산 줄마다 하나씩 쓴다", async () => {
  const blocked = [
    await bought({ paymentStatus: "unpaid" }),
    await bought({ fulfillmentStatus: "unfulfilled" }),
    await bought({ paymentStatus: "refunded" }),
    await bought({ paymentStatus: "partially_refunded" }, 1),
  ];
  for (const { orderId, orderItemId } of blocked) {
    expect((await reviews.forOrder(orderId))[0].writable).toBe(false);
    await expect(reviews.write(review(orderItemId))).rejects.toThrow(
      "산 사람만",
    );
    await expect(
      reviews.preparePhoto(orderItemId, "image/webp"),
    ).rejects.toThrow("산 사람만");
  }
  const { orderId, orderItemId } = await bought({
    fulfillmentStatus: "shipped",
  });
  expect(await reviews.forOrder(orderId)).toEqual([
    { orderItemId, writable: true, mine: null },
  ]);
  await reviews.write(review(orderItemId));
  // 다시 쓰면 새 리뷰가 생기지 않고 고쳐진다.
  await reviews.write(review(orderItemId, { rating: 3 }));
  expect((await reviews.forOrder(orderId))[0].mine).toMatchObject({
    rating: 3,
  });
  expect(await reviews.summary(productId)).toMatchObject({
    total: 1,
    averageLabel: "3.0",
  });
  expect(
    (await reviews.findAll(productId, everyReview(), page)).items[0],
  ).toMatchObject({
    author: "김**",
    optionLabel: "M",
    attributes: [{ name: "키", value: "165cm" }],
  });
  const owner = context.customer;
  context.customer = await addCustomer(context.db!, "다른이");
  await expect(reviews.write(review(orderItemId))).rejects.toThrow("산 사람만");
  expect(await reviews.forOrder(orderId)).toEqual([]);
  context.customer = owner;
});

it("모르는 항목과 남이 올린 사진을 받지 않는다", async () => {
  const { orderItemId } = await bought();
  for (const attributes of [
    [{ name: "혈액형", value: "A" }],
    [{ name: "키", value: "900" }],
    [{ name: "핏", value: "아무거나" }],
  ])
    await expect(
      reviews.write(review(orderItemId, { attributes })),
    ).rejects.toThrow("항목을 확인");
  const theirs = await addPhoto(context.db!, "theirs", "someone-else");
  await expect(
    reviews.write(review(orderItemId, { images: [theirs] })),
  ).rejects.toThrow("이미지");
  const mine = await addPhoto(context.db!, "mine", context.customer!.id);
  await reviews.write(review(orderItemId, { images: [mine] }));
  expect((await reviews.summary(productId)).photos).toBe(1);
});

it("사진과 키 구간, 고른 값으로 걸러 본다", async () => {
  const photo = await addPhoto(context.db!, "mine", context.customer!.id);
  const write = async (
    height: string,
    fit: string,
    images = [] as (typeof photo)[],
  ) =>
    reviews.write(
      review((await bought()).orderItemId, {
        content: `${height}cm 손님 리뷰`,
        images,
        attributes: [
          { name: "키", value: height },
          { name: "핏", value: fit },
        ],
      }),
    );
  await write("160", "잘 맞아요", [photo]);
  await write("165", "커요");
  await write("172", "잘 맞아요");
  const contents = async (filter: object) =>
    (
      await reviews.findAll(productId, { ...everyReview(), ...filter }, page)
    ).items.map((item) => item.content.slice(0, 3));
  expect(await contents({ photoOnly: true })).toEqual(["160"]);
  expect(await contents({ field: "키", value: "163–168cm" })).toEqual(["165"]);
  expect(await contents({ field: "핏", value: "잘 맞아요" })).toEqual([
    "172",
    "160",
  ]);
  expect((await reviews.summary(productId)).total).toBe(3);
});

it("관리자가 숨기고, 답글을 달고, 대표로 건다", async () => {
  const { orderItemId } = await bought();
  await reviews.write(review(orderItemId));
  const [row] = (await adminReviews.findAll(everything, page)).items;
  await adminReviews.manage(row.id, { reply: "고맙습니다", featured: true });
  expect(
    (await reviews.findAll(productId, everyReview(), page)).items[0].reply,
  ).toBe("고맙습니다");
  expect(
    (await adminReviews.findAll({ search: "", status: "unanswered" }, page))
      .total,
  ).toBe(0);
  await adminReviews.manage(row.id, { status: "hidden" });
  expect((await reviews.summary(productId)).total).toBe(0);
  // 손님이 고쳐도 숨긴 채로 남는다.
  await reviews.write(review(orderItemId, { rating: 1 }));
  expect((await reviews.findAll(productId, everyReview(), page)).total).toBe(0);
  const [saved] = await context
    .db!.select()
    .from(schema.reviews)
    .where(eq(schema.reviews.id, row.id));
  expect(saved).toMatchObject({ rating: 1, status: "hidden", featured: true });
});
