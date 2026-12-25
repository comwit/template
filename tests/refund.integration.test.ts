import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createClient, type Client } from "@libsql/client";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { v7 as uuid } from "uuid";
import type { Database } from "@/server/db";
import * as schema from "@/server/db/schema";
import { fakeToss } from "./fake-toss";

const context = vi.hoisted(() => ({
  db: null as Database | null,
  env: {} as Record<string, string | undefined>,
}));
vi.mock("@/server/db", () => ({ getDb: async () => context.db! }));
vi.mock("@/server/storage", () => ({
  createPresignedDownloadUrl: async () => ({
    url: "https://assets.invalid/file",
    method: "GET",
    headers: {},
    expiresAt: "2099-01-01T00:00:00.000Z",
  }),
}));
import {
  enrollmentRepository,
  operationsRepository,
  orderRepository,
  paymentRepository,
  purchaseRepository,
} from "@/server/repository";
import {
  presentOrderDetail,
  presentQuote,
} from "@/server/course/presenters";

let dir: string;
let client: Client;
let toss: ReturnType<typeof fakeToss>;
const customer = { id: "customer", email: "customer@example.test" };
const admin = "admin";
const T0 = new Date("2026-12-01T10:00:00+09:00");
const afterDays = (days: number) =>
  vi.setSystemTime(new Date(T0.getTime() + days * 86_400_000));

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: T0 });
  for (const [key, value] of Object.entries({
    PAYMENT_MODE: "test",
    TOSS_CLIENT_KEY: "test_fake",
    TOSS_SECRET_KEY: "test_fake",
    TOSS_MID: "fake-mid",
    APP_URL: "http://localhost:3000",
    REFUND_WINDOW_DAYS: undefined,
    REFUND_FULL_PROGRESS: undefined,
    REFUND_PROGRESS_LIMIT: undefined,
  }))
    vi.stubEnv(key, value);
  toss = fakeToss();
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
    expect(String(url)).toMatch(/^https:\/\/api\.tosspayments\.com\//);
    return toss.handle(String(url), init);
  });
  dir = mkdtempSync(join(tmpdir(), "course-refund-test-"));
  client = createClient({ url: `file:${join(dir, "db.sqlite")}` });
  context.db = drizzle(client, { schema }) as unknown as Database;
  await migrate(context.db, { migrationsFolder: "./migrations" });
  await context.db.insert(schema.appAuthUser).values({
    ...customer,
    name: "손님",
    emailVerified: true,
    createdAt: T0,
    updatedAt: T0,
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  client.close();
  rmSync(dir, { recursive: true, force: true });
});

const stamp = { createdAt: T0, updatedAt: T0, deletedAt: null };
async function addCourse(id: string, price: number, count: number) {
  const db = context.db!;
  await db.insert(schema.courses).values({
    id,
    title: `${id} 강의`,
    slug: id,
    price,
    status: "published",
    lessonCount: count,
    ...stamp,
  } as typeof schema.courses.$inferInsert);
  await db
    .insert(schema.sections)
    .values({ id: `${id}-s`, courseId: id, title: "전체", ...stamp });
  await db.insert(schema.lessons).values(
    Array.from({ length: count }, (_, index) => ({
      id: `${id}-${index + 1}`,
      courseId: id,
      sectionId: `${id}-s`,
      title: `${index + 1}레슨`,
      position: index,
      durationSeconds: 600,
      ...stamp,
    })),
  );
}
const key = () => uuid();
async function buy(
  itemId: string,
  itemType: "course" | "product" = "course",
  couponCode: string | null = null,
) {
  const order = await orderRepository.create(
    { itemType, itemId, couponCode, requestKey: key(), contact: null },
    customer,
  );
  const paymentKey = `pay-${order.id}`;
  await paymentRepository.confirm(
    { orderId: order.number, paymentKey, amount: order.total },
    customer.id,
  );
  return { id: order.id, paymentKey, total: order.total };
}
const watch = async (course: string, ...lessons: number[]) => {
  for (const lesson of lessons)
    await enrollmentRepository.saveProgress(customer.id, {
      lessonId: `${course}-${lesson}`,
      positionSeconds: 12,
      completed: false,
    });
};
const ask = (orderId: string) =>
  paymentRepository.createRefundRequest(
    { orderId, reason: "사정이 생겨 못 듣게 됐어요" },
    customer.id,
  );
const decide = (
  requestId: string,
  more: { amount?: number | null; note?: string; approve?: boolean; requestKey?: string } = {},
) =>
  paymentRepository.decideRefundRequest(
    { requestId, approve: true, note: "", amount: null, requestKey: key(), ...more },
    admin,
  );
const view = async (id: string) =>
  presentOrderDetail(await orderRepository.findById(id, customer.id));

it("할인과 쿠폰이 없으면 「무료」가 아니라 0원으로 적는다", async () => {
  await addCourse("knit", 48_000, 12);
  const preview = presentQuote(
    await orderRepository.quote(
      { itemType: "course", itemId: "knit", couponCode: null },
      customer.id,
    ),
  );
  expect(preview).toMatchObject({
    listPriceLabel: "48,000원",
    couponDiscountLabel: "0원",
    totalLabel: "48,000원",
  });
  const order = await buy("knit");
  expect(await view(order.id)).toMatchObject({
    listPriceLabel: "48,000원",
    discountLabel: "0원",
    couponDiscountLabel: "0원",
    totalLabel: "48,000원",
  });
});

it("결제 → 일부 수강 → 신청 → 승인까지 들은 만큼만 빼고 부분 환불한다", async () => {
  await addCourse("knit", 48_000, 12);
  const order = await buy("knit");
  expect((await view(order.id)).refundQuote).toMatchObject({ amount: 48_000 });
  await watch("knit", 1, 2, 3);
  // 같은 레슨을 다시 열어도 한 번만 센다.
  await watch("knit", 3);
  afterDays(40);
  const before = await view(order.id);
  expect(before.canRequestRefund).toBe(true);
  expect(before.refundQuote).toMatchObject({
    amount: 36_000,
    lines: [{ formula: "48,000원 ÷ 12레슨 × 3레슨", deductionLabel: "−12,000원" }],
  });

  // 단추를 두 번 눌러 동시에 들어와도 신청은 하나만 남는다.
  const asked = await Promise.allSettled([ask(order.id), ask(order.id)]);
  expect(asked.map((result) => result.status).sort()).toEqual(["fulfilled", "rejected"]);
  await expect(ask(order.id)).rejects.toThrow("이미 접수된");
  const requestId = (await view(order.id)).refundRequest!.id;
  const [row] = (
    await paymentRepository.findRefundRequests(
      { search: "", status: "pending" },
      { page: 1, limit: 20 },
    )
  ).items;
  expect(row.quote?.amount).toBe(36_000);

  const requestKey = key();
  await decide(requestId, { amount: 36_000, requestKey });
  // 같은 승인을 두 번 보내도 한 번만 취소한다.
  await decide(requestId, { amount: 36_000, requestKey });
  expect(toss.state.cancelCalls).toBe(1);
  expect(toss.payments.get(order.paymentKey)).toMatchObject({
    status: "PARTIAL_CANCELED",
    balanceAmount: 12_000,
  });
  const after = await view(order.id);
  expect(after).toMatchObject({
    status: "refunded",
    paymentStatus: "partially_refunded",
    paymentLabel: "일부 환불",
    canRequestRefund: false,
    refundQuote: null,
    refundRequest: { status: "approved", refundedLabel: "36,000원" },
    payment: { status: "done", refundedAmount: 36_000, refundableAmount: 12_000 },
  });
  // 환불이 끝나면 강의실이 닫히고 진도도 저장되지 않는다.
  await expect(enrollmentRepository.player("knit", customer.id)).rejects.toThrow();
  await expect(watch("knit", 4)).rejects.toThrow("수강 중인 강의가 아닙니다");
  await expect(ask(order.id)).rejects.toThrow("결제가 완료된 주문만");
  expect(await operationsRepository.dashboard()).toMatchObject({
    gross: 48_000,
    refunded: 36_000,
    pendingRefunds: 0,
  });

  // 뒤늦게 온 웹훅이나 대사가 끝난 주문을 다시 열지 않는다.
  await paymentRepository.reconcile(after.payment!.id);
  expect(await view(order.id)).toMatchObject({
    status: "refunded",
    paymentStatus: "partially_refunded",
  });
});

it("들은 기록이 없으면 언제든 전액을 돌려주고 결제를 모두 취소한다", async () => {
  await addCourse("knit", 48_000, 12);
  const order = await buy("knit");
  // 열기만 하고 재생하지 않은 레슨은 세지 않는다.
  await enrollmentRepository.saveProgress(customer.id, {
    lessonId: "knit-1",
    positionSeconds: 0,
    completed: false,
  });
  afterDays(100);
  await decide(await ask(order.id));
  expect(await view(order.id)).toMatchObject({
    status: "refunded",
    paymentStatus: "refunded",
    payment: { status: "cancelled", refundedAmount: 48_000 },
  });
});

it("신청한 뒤에 더 들으면 승인할 때 다시 계산하고, 손님에게 불리한 금액은 막는다", async () => {
  await addCourse("knit", 48_000, 12);
  const order = await buy("knit");
  await watch("knit", 1);
  const requestId = await ask(order.id);
  await watch("knit", 2, 3);
  // 관리자가 예전 금액을 보고 눌렀다. 이유 없이 더 많이 나가지 않는다.
  await expect(decide(requestId, { amount: 44_000 })).rejects.toThrow("36,000원");
  await expect(
    decide(requestId, { amount: 30_000, note: "수수료" }),
  ).rejects.toThrow("적게 환불할 수 없습니다");
  await expect(
    decide(requestId, { amount: 48_001, note: "이유" }),
  ).rejects.toThrow("까지만");
  expect(toss.state.cancelCalls).toBe(0);
  await decide(requestId, { amount: 48_000, note: "영상이 나오지 않았음" });
  expect(await view(order.id)).toMatchObject({
    paymentStatus: "refunded",
    refundRequest: { status: "approved", note: "영상이 나오지 않았음" },
  });
});

it("모두 들어도 신청은 받고, 관리자가 이유를 적어야 돌려준다", async () => {
  await addCourse("knit", 48_000, 2);
  const order = await buy("knit");
  await watch("knit", 1, 2);
  expect(await view(order.id)).toMatchObject({
    canRequestRefund: true,
    refundQuote: { amount: 0, max: 48_000 },
  });
  const requestId = await ask(order.id);
  await expect(decide(requestId)).rejects.toThrow("0원");
  await expect(decide(requestId, { approve: false })).rejects.toThrow("거절하는 이유");
  await decide(requestId, { approve: false, note: "모두 들으셨어요" });
  expect((await view(order.id)).refundRequest).toMatchObject({ status: "rejected" });
  // 거절된 뒤에도 다시 신청할 수 있다.
  await decide(await ask(order.id), { amount: 10_000, note: "불편을 드려 일부 환불" });
  expect((await view(order.id)).payment).toMatchObject({ refundedAmount: 10_000 });
});

it("쿠폰으로 낸 돈을 기준으로 하고, 가게가 정한 전액 범위와 옛 환경변수를 다룬다", async () => {
  await addCourse("knit", 50_000, 10);
  await context.db!.insert(schema.coupons).values({
    id: uuid(),
    code: "WELCOME10",
    name: "첫 수강",
    type: "percent",
    value: 10,
    ...stamp,
  });
  // 예전 가게의 .env: 0일, 10%부터 신청 불가. 더는 손님을 막지 않는다.
  vi.stubEnv("REFUND_WINDOW_DAYS", "0");
  vi.stubEnv("REFUND_PROGRESS_LIMIT", "10");
  const order = await buy("knit", "course", "WELCOME10");
  expect(order.total).toBe(45_000);
  await watch("knit", 1, 2);
  expect((await view(order.id)).refundQuote).toMatchObject({ amount: 36_000 });
  vi.stubEnv("REFUND_FULL_PROGRESS", "30");
  expect((await view(order.id)).refundQuote).toMatchObject({ amount: 45_000 });
  afterDays(7);
  expect((await view(order.id)).refundQuote).toMatchObject({ amount: 45_000 });
  const requestId = await ask(order.id);
  // 8일째에 처리해도 신청한 날로 본다.
  afterDays(8);
  await decide(requestId, { amount: 45_000 });
  expect((await view(order.id)).paymentStatus).toBe("refunded");
  vi.stubEnv("REFUND_WINDOW_DAYS", "일주일");
  expect(() => operationsRepository.settings()).toThrow("환경설정");
});

it("묶음은 강의마다 셈하고, 따로 산 강의의 기록은 섞지 않는다", async () => {
  const db = context.db!;
  await addCourse("bread", 60_000, 6);
  await addCourse("photo", 30_000, 10);
  await db.insert(schema.products).values({
    id: "set",
    title: "빵과 사진",
    slug: "set",
    kind: "bundle",
    price: 72_000,
    status: "published",
    courseCount: 2,
    ...stamp,
  });
  await db.insert(schema.productCourses).values(
    ["bread", "photo"].map((courseId, position) => ({
      id: uuid(),
      productId: "set",
      courseId,
      position,
      ...stamp,
    })),
  );
  const order = await buy("set", "product");
  await watch("bread", 1, 2);
  await watch("photo", 1);
  // 72,000원을 2:1로 나눠 48,000 × 2/6 + 24,000 × 1/10 을 뺀다.
  expect((await view(order.id)).refundQuote).toMatchObject({ amount: 53_600 });
  // 묶음에서 강의를 빼거나 레슨을 지워도 이미 산 손님의 금액은 줄지 않는다.
  await db.delete(schema.productCourses).where(eq(schema.productCourses.courseId, "photo"));
  await db
    .update(schema.lessons)
    .set({ deletedAt: new Date(T0.getTime() + 60_000) })
    .where(eq(schema.lessons.id, "bread-6"));
  expect((await view(order.id)).refundQuote).toMatchObject({ amount: 53_600 });
  await decide(await ask(order.id));
  for (const course of ["bread", "photo"])
    expect(await enrollmentRepository.findActive(course, customer.id)).toBeNull();
  expect(await purchaseRepository.findActive("set", customer.id)).toBeNull();

  // 환불받은 강의를 다시 사면 예전에 들은 레슨은 빼지 않는다.
  afterDays(3);
  const again = await buy("bread");
  expect((await view(again.id)).refundQuote).toMatchObject({ amount: 60_000 });
  await watch("bread", 1);
  expect((await view(again.id)).refundQuote).toMatchObject({ amount: 48_000 });
});

it("파일 상품은 내려받은 파일만큼 뺀다", async () => {
  const db = context.db!;
  await db.insert(schema.products).values({
    id: "files",
    title: "도안 모음",
    slug: "files",
    kind: "file",
    price: 20_000,
    status: "published",
    fileCount: 4,
    ...stamp,
  });
  await db.insert(schema.productFiles).values(
    [1, 2, 3, 4].map((n) => ({
      id: `file-${n}`,
      productId: "files",
      ownerId: admin,
      name: `도안 ${n}`,
      storageKey: `files/${n}`,
      contentType: "application/pdf",
      status: "ready" as const,
      position: n,
      ...stamp,
    })),
  );
  const order = await buy("files", "product");
  await purchaseRepository.downloadLink("file-1", customer.id);
  await purchaseRepository.downloadLink("file-1", customer.id);
  expect((await view(order.id)).refundQuote).toMatchObject({
    amount: 15_000,
    lines: [{ formula: "20,000원 ÷ 4파일 × 1파일" }],
  });
});

it("수강 기간이 끝난 뒤에도 신청은 받는다", async () => {
  await addCourse("knit", 48_000, 12);
  const order = await buy("knit");
  await context
    .db!.update(schema.enrollments)
    .set({ expiresAt: new Date(T0.getTime() + 30 * 86_400_000) });
  afterDays(29);
  expect((await view(order.id)).refundQuote).toMatchObject({ amount: 48_000 });
  afterDays(31);
  await expect(enrollmentRepository.player("knit", customer.id)).rejects.toThrow("기간이 끝났");
  expect(await view(order.id)).toMatchObject({
    canRequestRefund: true,
    refundQuote: { amount: 0 },
  });
  await ask(order.id);
});

it("토스에서 직접 일부 취소한 주문은 수강을 두고, 남은 돈에서 셈한다", async () => {
  await addCourse("knit", 48_000, 12);
  const order = await buy("knit");
  await watch("knit", 1);
  toss.cancel(toss.payments.get(order.paymentKey)!, 10_000, "토스에서 직접 취소");
  await paymentRepository.reconcile((await view(order.id)).payment!.id);
  expect(await view(order.id)).toMatchObject({
    status: "confirmed",
    paymentStatus: "partially_refunded",
    canRequestRefund: true,
    refundQuote: { amount: 34_000, max: 38_000 },
  });
  expect(await enrollmentRepository.findActive("knit", customer.id)).not.toBeNull();
  await decide(await ask(order.id));
  expect((await view(order.id)).payment).toMatchObject({ refundedAmount: 44_000 });
});

it("취소 응답이 끊겨도 다시 확인하면 한 번만 환불한다", async () => {
  await addCourse("knit", 48_000, 12);
  const order = await buy("knit");
  await watch("knit", 1);
  const requestId = await ask(order.id);
  toss.state.dropNextResponse = true;
  const requestKey = key();
  await expect(decide(requestId, { amount: 44_000, requestKey })).rejects.toThrow();
  expect((await view(order.id)).payment?.pendingRefundId).toBeTruthy();
  await expect(decide(requestId, { amount: 44_000 })).rejects.toThrow("진행 중인 환불");
  await paymentRepository.reconcilePending();
  expect(await view(order.id)).toMatchObject({
    status: "refunded",
    payment: { refundedAmount: 44_000, pendingRefundId: null },
    refundRequest: { status: "approved" },
  });
  expect(toss.state.cancelCalls).toBe(1);
});

it("일부만 취소할 수 없는 결제는 막히지 않고 전액으로 늘릴 수 있다", async () => {
  await addCourse("knit", 48_000, 12);
  toss.state.partial = false;
  const order = await buy("knit");
  await watch("knit", 1);
  const requestId = await ask(order.id);
  await expect(decide(requestId, { amount: 44_000 })).rejects.toThrow("이 금액만 취소할 수 없습니다");
  expect(await view(order.id)).toMatchObject({
    status: "confirmed",
    payment: { pendingRefundId: null, refundedAmount: 0 },
    refundRequest: { status: "pending" },
  });
  await decide(requestId, { amount: 48_000, note: "부분 취소가 안 되는 결제" });
  expect((await view(order.id)).paymentStatus).toBe("refunded");
});

it("관리자가 신청 없이 환불하고, 끝난 주문에 더 돌려줄 수 있다", async () => {
  await addCourse("knit", 48_000, 12);
  const order = await buy("knit");
  await watch("knit", 1, 2, 3);
  const give = (amount: number | null, requestKey = key()) =>
    paymentRepository.requestRefund(
      { orderId: order.id, reason: "전화로 요청", amount, requestKey },
      admin,
    );
  await expect(give(1_000)).rejects.toThrow("적게");
  const same = key();
  await give(null, same);
  await give(null, same);
  expect((await view(order.id)).payment).toMatchObject({ refundedAmount: 36_000 });
  await expect(give(12_001)).rejects.toThrow("까지만");
  await give(12_000);
  expect(await view(order.id)).toMatchObject({
    status: "refunded",
    paymentStatus: "refunded",
    payment: { status: "cancelled", refundableAmount: 0 },
  });
  expect(toss.state.cancelCalls).toBe(2);
});

it("다른 손님의 주문은 신청하지 못한다", async () => {
  await addCourse("knit", 48_000, 12);
  const order = await buy("knit");
  await expect(
    paymentRepository.createRefundRequest({ orderId: order.id, reason: "내 것 아님" }, "someone"),
  ).rejects.toThrow("주문을 찾을 수 없습니다");
});
