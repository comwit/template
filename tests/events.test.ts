import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { v7 as uuid } from "uuid";
import type { Database } from "@/server/db";
import {
  freshArticle,
  freshEvent,
  freshNotice,
  periodLabel,
  phaseOf,
  type EventInput,
} from "@/lib/content";
import { emptyProductDetail, freshCoupon } from "@/lib/commerce";
import type { ImageAsset } from "@/lib/image";
import {
  kstInputToTime,
  kstInputValue,
  kstMidnight,
  kstShortDate,
} from "@/lib/kst";
import { addCustomer, addPhoto, ASSETS, openTestDb } from "./content-support";

const context = vi.hoisted(() => ({
  db: null as Database | null,
  admin: true,
  customer: null as { id: string } | null,
}));
vi.mock("@/server/db", () => ({ getDb: async () => context.db! }));
vi.mock("@/server/config", () => ({
  config: {
    SHOP_NAME: "Test shop",
    COMWIT_STORAGE_PUBLIC_BASE_URL: "https://assets.invalid",
  },
}));
vi.mock("@/server/auth", () => ({
  requireAdmin: async () => {
    if (!context.admin) throw new Error("Unauthorized");
    return { id: "admin" };
  },
  currentCustomer: async () => context.customer,
}));
vi.mock("next/server", () => ({ after() {}, connection: async () => {} }));
import { adminArticles } from "@/services/admin/api/articles";
import { adminCoupons } from "@/services/admin/api/coupons";
import { adminEvents } from "@/services/admin/api/events";
import { adminNotices } from "@/services/admin/api/notices";
import { articles } from "@/services/app/api/articles";
import { events } from "@/services/app/api/events";
import { notices } from "@/services/app/api/notices";
import { catalogRepository, couponRepository } from "@/server/repository";

const page = { page: 1, limit: 20 };
const MINUTE = 60_000;
/** 2027년 1월 5일 0시(한국). */
const OPEN = Date.parse("2027-01-05T00:00:00+09:00");
const CLOSE = Date.parse("2027-01-12T00:00:00+09:00");
let close: () => void;
let image: ImageAsset;
const draft = (change: Partial<EventInput> = {}): EventInput => ({
  ...freshEvent(),
  image,
  title: "겨울 기획전",
  slug: "winter",
  status: "published",
  ...change,
});

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: OPEN - MINUTE });
  const opened = await openTestDb();
  context.db = opened.db;
  context.admin = true;
  context.customer = null;
  close = opened.close;
  image = await addPhoto(opened.db, "winter");
});
afterEach(() => {
  vi.useRealTimers();
  close();
});

describe("한국 시간", () => {
  it("관리자가 적은 시각과 저장한 값이 서로 맞는다", () => {
    expect(kstInputToTime("2027-01-05T00:00")).toBe(OPEN);
    expect(kstInputValue(OPEN)).toBe("2027-01-05T00:00");
    expect(kstInputToTime("")).toBeNull();
    expect(kstMidnight(OPEN + 5 * 60 * MINUTE)).toBe(OPEN);
    expect(kstMidnight(OPEN - 1)).toBe(OPEN - 24 * 60 * MINUTE);
    expect(kstShortDate(OPEN, OPEN)).toBe("1.5");
    expect(kstShortDate(OPEN - 1, OPEN)).toBe("1.4");
    expect(kstShortDate(OPEN, OPEN - 30 * 24 * 60 * MINUTE)).toBe("2027.1.5");
  });
  it("시작 시각에 열리고 끝 시각에 닫힌다", () => {
    const period = { startsAt: OPEN, endsAt: CLOSE };
    expect(phaseOf(period, OPEN - 1)).toBe("scheduled");
    expect(phaseOf(period, OPEN)).toBe("open");
    expect(phaseOf(period, CLOSE - 1)).toBe("open");
    expect(phaseOf(period, CLOSE)).toBe("ended");
    expect(phaseOf({ startsAt: null, endsAt: null })).toBe("open");
    // 끝이 자정이면 그 전날까지로 적는다.
    expect(periodLabel(period, OPEN)).toBe("1.5 – 1.11");
    expect(periodLabel({ startsAt: null, endsAt: null })).toBe("상시");
  });
});

describe("이벤트", () => {
  it("한국 시간에 맞춰 저절로 열리고 닫힌다", async () => {
    await adminEvents.save(draft({ startsAt: OPEN, endsAt: CLOSE }));
    // 시작 전에는 목록에도 없고 주소로 들어와도 없다.
    expect((await events.findAll(page)).total).toBe(0);
    expect(await events.find("winter")).toBeNull();
    expect(
      (await adminEvents.findAll({ search: "", status: "scheduled" }, page))
        .items[0].statusLabel,
    ).toBe("예정");

    vi.setSystemTime(OPEN);
    expect((await events.findAll(page)).items[0]).toMatchObject({
      phase: "open",
      periodLabel: "1.5 – 1.11",
    });
    expect((await events.find("winter"))?.title).toBe("겨울 기획전");

    vi.setSystemTime(CLOSE);
    expect((await events.find("winter"))?.phase).toBe("ended");
    expect(
      (await adminEvents.findAll({ search: "", status: "ended" }, page)).total,
    ).toBe(1);
    expect(
      (await adminEvents.findAll({ search: "", status: "open" }, page)).total,
    ).toBe(0);
  });
  it("초안, 지운 이벤트, 없는 주소는 열리지 않는다", async () => {
    const id = await adminEvents.save(draft({ status: "draft" }));
    expect(await events.find("winter")).toBeNull();
    await adminEvents.save(draft({ id }));
    expect(await events.find("winter")).not.toBeNull();
    await adminEvents.remove(id);
    expect(await events.find("winter")).toBeNull();
    expect(await events.find("nothing")).toBeNull();
  });
  it("진행 중인 이벤트를 끝난 것보다 먼저 보여 준다", async () => {
    vi.setSystemTime(CLOSE);
    await adminEvents.save(draft({ slug: "open", startsAt: OPEN - MINUTE }));
    await adminEvents.save(
      draft({ slug: "ended", startsAt: OPEN, endsAt: CLOSE }),
    );
    // 시작을 비운 이벤트는 방금 만든 것이라 맨 앞에 온다.
    await adminEvents.save(draft({ slug: "now" }));
    expect((await events.findAll(page)).items.map((item) => item.slug)).toEqual(
      ["now", "open", "ended"],
    );
  });
  it("본문의 상품은 판매 중인 것만 나오고 쿠폰은 진행 중일 때만 나온다", async () => {
    const save = (slug: string, status: "active" | "archived") =>
      catalogRepository.save(
        {
          name: slug,
          slug,
          categoryId: null,
          description: "",
          status,
          images: [],
          detail: emptyProductDetail(),
          skus: [{ code: slug, options: [], price: 1000, active: true }],
        },
        "admin",
      );
    const [selling, stopped] = [
      await save("selling", "active"),
      await save("stopped", "archived"),
    ];
    const couponId = await adminCoupons.save({
      ...freshCoupon(),
      code: "WINTER",
      name: "겨울 쿠폰",
      value: 1000,
    });
    await adminEvents.save(
      draft({
        startsAt: OPEN,
        endsAt: CLOSE,
        couponId,
        body: [
          { type: "text", markdown: "**따뜻하게**" },
          { type: "products", productIds: [stopped, selling] },
          { type: "products", productIds: [stopped] },
        ],
      }),
    );
    vi.setSystemTime(OPEN);
    const open = (await events.find("winter"))!;
    expect(open.body).toHaveLength(2);
    expect(open.body[1]).toMatchObject({
      type: "products",
      products: [{ id: selling }],
    });
    expect(open.coupon).toMatchObject({
      benefitLabel: "1,000원",
      claimable: true,
    });
    const customer = await addCustomer(context.db!);
    await couponRepository.claim({ couponId }, customer.id);
    context.customer = customer;
    expect((await events.find("winter"))!.coupon).toMatchObject({
      claimable: false,
      stateLabel: "받았어요",
    });
    vi.setSystemTime(CLOSE);
    expect((await events.find("winter"))!.coupon).toBeNull();
  });
  it("관리자만 고치고, 겹치는 주소와 거꾸로 된 기간과 모르는 사진을 막는다", async () => {
    await adminEvents.save(draft());
    await expect(adminEvents.save(draft())).rejects.toThrow("이미 사용 중인");
    await expect(
      adminEvents.save(draft({ slug: "b", startsAt: CLOSE, endsAt: OPEN })),
    ).rejects.toThrow("시작보다 뒤로");
    await expect(
      adminEvents.save(
        draft({
          slug: "b",
          image: { ...image, url: `${ASSETS}/products/none.webp` },
        }),
      ),
    ).rejects.toThrow("이미지");
    await expect(
      adminEvents.save(
        draft({
          slug: "b",
          body: [{ type: "products", productIds: [uuid()] }],
        }),
      ),
    ).rejects.toThrow("지운 상품");
    context.admin = false;
    await expect(adminEvents.save(draft({ slug: "c" }))).rejects.toThrow();
    await expect(
      adminEvents.findAll({ search: "", status: "" }, page),
    ).rejects.toThrow();
  });
});

describe("매거진과 공지", () => {
  it("예약한 글은 그 시각에 공개한다", async () => {
    await adminArticles.save({
      ...freshArticle(),
      image,
      slug: "length",
      title: "기장 고르기",
      status: "published",
      publishedAt: OPEN,
    });
    expect(await articles.find("length")).toBeNull();
    expect((await articles.findAll(page)).total).toBe(0);
    vi.setSystemTime(OPEN);
    expect((await articles.find("length"))?.dateLabel).toBe("2027. 01. 05.");
    expect((await articles.findAll(page)).total).toBe(1);
  });
  it("고정한 공지가 먼저 나오고, 자주 묻는 것은 정한 순서를 따른다", async () => {
    const save = (title: string, pinned: boolean, publishedAt: number) =>
      adminNotices.save({
        ...freshNotice(),
        title,
        pinned,
        publishedAt,
        status: "published",
      });
    await save("배송 안내", true, OPEN - 10 * MINUTE);
    await save("새 소식", false, OPEN - 5 * MINUTE);
    const hidden = await save("예약", false, OPEN + MINUTE);
    const list = await notices.findAll(page);
    expect(list.items.map((item) => item.title)).toEqual([
      "배송 안내",
      "새 소식",
    ]);
    expect(await notices.find(hidden)).toBeNull();
    expect(await notices.find("잘못된 주소")).toBeNull();
    const faq = (question: string, position: number, status = "published") =>
      adminNotices.saveFaq({
        question,
        answer: "답",
        position,
        status: status as "published",
      });
    await faq("둘째", 2);
    await faq("첫째", 1);
    await faq("초안", 0, "draft");
    expect((await notices.faqs()).map((item) => item.question)).toEqual([
      "첫째",
      "둘째",
    ]);
  });
});
