import { readdirSync, readFileSync } from "node:fs";
import { createClient } from "@libsql/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { v7 as uuid } from "uuid";
import type { Database } from "@/server/db";
import * as schema from "@/server/db/schema";
import { emptyProductDetail, freshCoupon } from "@/lib/commerce";
import { freshArticle, freshEvent, freshNotice } from "@/lib/content";
import type { ImageAsset } from "@/lib/image";
import {
  homeSection,
  sectionsOf,
  storefrontDocument,
  storefrontSchema,
} from "@/lib/storefront";
import { addCustomer, addPhoto, openTestDb } from "./content-support";

const context = vi.hoisted(() => ({ db: null as Database | null }));
vi.mock("@/server/db", () => ({ getDb: async () => context.db! }));
vi.mock("@/server/config", () => ({
  config: {
    SHOP_NAME: "Test shop",
    COMWIT_STORAGE_PUBLIC_BASE_URL: "https://assets.invalid",
  },
}));
vi.mock("@/server/auth", () => ({
  requireAdmin: async () => ({ id: "admin" }),
}));
vi.mock("next/server", () => ({ after() {}, connection: async () => {} }));
import { adminStorefront } from "@/services/admin/api/storefront";
import { storefront } from "@/services/app/api/storefront";
import {
  articleRepository,
  catalogRepository,
  couponRepository,
  eventRepository,
  faqRepository,
  noticeRepository,
} from "@/server/repository";

let close: () => void;
let image: ImageAsset;
beforeEach(async () => {
  const opened = await openTestDb();
  context.db = opened.db;
  close = opened.close;
  image = await addPhoto(opened.db, "home");
});
afterEach(() => close());

const addProduct = (slug: string) =>
  catalogRepository.save(
    {
      name: slug,
      slug,
      categoryId: null,
      description: "",
      status: "active",
      images: [],
      detail: emptyProductDetail(),
      skus: [{ code: slug, options: [], price: 10000, active: true }],
    },
    "admin",
  );
/** `sections` 가 생기기 전에 저장한 문서를 그대로 넣는다. */
async function saveOldDocument(content: object) {
  const now = new Date();
  await context.db!.insert(schema.storefrontContent).values({
    id: uuid(),
    slug: "home",
    content: JSON.stringify(content),
    createdAt: now,
    updatedAt: now,
  });
}
const types = (sections: { type: string }[]) =>
  sections.map((section) => section.type);

describe("홈 구역", () => {
  it("옛 문서는 배너, 카테고리, 진열, 새 상품 순서 그대로 나오고 새 구역은 그 아래에 붙는다", async () => {
    const [first, second] = [
      await addProduct("first"),
      await addProduct("second"),
    ];
    await catalogRepository.saveCategory(
      { name: "팬츠", slug: "pants" },
      "admin",
    );
    await saveOldDocument({
      banners: [{ image, alt: "배너", href: "/products", enabled: true }],
      collections: [
        { title: "WEEKLY", productIds: [second, first], image },
        { title: "LENGTH", productIds: [first] },
      ],
    });
    const home = await storefront.find();
    expect(types(home.sections)).toEqual([
      "banners",
      "categories",
      "products",
      "products",
      "products",
    ]);
    // 진열에 붙여 둔 큰 사진도 함께 옮겨 온다.
    expect(home.sections[2]).toMatchObject({
      title: "WEEKLY",
      image,
      products: [{ id: second }, { id: first }],
    });
    expect(home.sections[4]).toMatchObject({ source: "new" });

    // 관리자에서 열어 그대로 저장해도 손님 화면은 같다.
    const document = await adminStorefront.find();
    expect(types(document.sections)).toEqual([
      "banners",
      "categories",
      "products",
      "products",
      "products",
      "events",
      "articles",
      "reviews",
    ]);
    await adminStorefront.save(document);
    expect(await storefront.find()).toEqual(home);
    const [row] = await context.db!.select().from(schema.storefrontContent);
    expect(JSON.parse(row.content)).not.toHaveProperty("collections");
  });
  it("진열이 없던 홈은 신상품을 보여 준다", async () => {
    await addProduct("only");
    expect((await storefront.find()).sections).toMatchObject([
      { type: "products", source: "new", products: [{ slug: "only" }] },
    ]);
  });
  it("순서를 바꾸고 끄고 제목을 고친 것이 그대로 나온다", async () => {
    const id = await addProduct("first");
    const document = storefrontDocument(null);
    await adminStorefront.save({
      ...document,
      sections: [
        homeSection("products", { title: "추천", productIds: [id] }),
        homeSection("products", { title: "신상", source: "new" }),
        homeSection("products", {
          title: "숨김",
          source: "new",
          enabled: false,
        }),
      ],
    });
    expect(
      (await storefront.find()).sections.map((section) =>
        "title" in section ? section.title : section.type,
      ),
    ).toEqual(["추천", "신상"]);
    expect(
      storefrontSchema.safeParse({
        sections: [homeSection("events"), homeSection("events")],
      }).success,
    ).toBe(false);
    expect(sectionsOf({ sections: [], collections: [] })).toEqual([]);
  });
  it("베스트는 최근 결제한 수량으로 정하고 판 적이 없으면 숨는다", async () => {
    const [a, b, old] = [
      await addProduct("a"),
      await addProduct("b"),
      await addProduct("old"),
    ];
    await adminStorefront.save({
      ...storefrontDocument(null),
      sections: [homeSection("products", { title: "베스트", source: "best" })],
    });
    expect((await storefront.find()).sections).toEqual([]);
    const customer = await addCustomer(context.db!);
    const sell = async (
      productId: string,
      quantity: number,
      change: Partial<typeof schema.orders.$inferInsert> = {},
      refundedQuantity = 0,
    ) => {
      const id = uuid();
      const stamp = { createdAt: new Date(), updatedAt: new Date() };
      await context.db!.insert(schema.orders).values({
        id,
        number: id,
        customerId: customer.id,
        requestKey: id,
        status: "confirmed",
        paymentStatus: "paid",
        subtotal: 10000,
        shippingFee: 0,
        total: 10000,
        shippingAddress: "{}",
        customerEmail: "",
        expiresAt: new Date(),
        ...stamp,
        ...change,
      });
      const { skus } = await catalogRepository.findById(productId);
      await context.db!.insert(schema.orderItems).values({
        id: uuid(),
        orderId: id,
        skuId: skus[0].id,
        productName: "",
        skuCode: "",
        options: "[]",
        unitPrice: 10000,
        quantity,
        refundedQuantity,
        ...stamp,
      });
    };
    await sell(a, 5, {}, 4);
    await sell(b, 2);
    await sell(a, 9, { paymentStatus: "unpaid" });
    await sell(old, 9, {
      createdAt: new Date(Date.now() - 40 * 24 * 60 * 60_000),
    });
    const [best] = (await storefront.find()).sections;
    expect(best).toMatchObject({ products: [{ id: b }, { id: a }] });
  });
});

describe("비어 있으면 숨기", () => {
  const nothing = {
    events: false,
    articles: false,
    notices: false,
    faqs: false,
    coupons: false,
  };
  it("아무것도 쓰지 않는 가게에는 메뉴도 구역도 띠도 없다", async () => {
    expect(await storefront.find()).toMatchObject({
      sections: [],
      announcements: [],
      menus: nothing,
    });
  });
  it("공개한 것이 하나라도 생기면 그 메뉴만 열린다", async () => {
    await eventRepository.save(
      { ...freshEvent(), title: "초안", image },
      "admin",
    );
    expect((await storefront.find()).menus).toEqual(nothing);
    await eventRepository.save(
      {
        ...freshEvent(),
        title: "끝난 것",
        image,
        status: "published",
        endsAt: 1,
      },
      "admin",
    );
    // 끝난 이벤트는 목록 메뉴에는 남고 홈 구역에는 나오지 않는다.
    const ended = await storefront.find();
    expect(ended.menus.events).toBe(true);
    expect(ended.sections).toEqual([]);
    await eventRepository.save(
      { ...freshEvent(), title: "진행 중", image, status: "published" },
      "admin",
    );
    await articleRepository.save(
      { ...freshArticle(), title: "글", image, status: "published" },
      "admin",
    );
    await noticeRepository.save(
      { ...freshNotice(), title: "공지", status: "published" },
      "admin",
    );
    await faqRepository.save(
      { question: "질문", answer: "", position: 0, status: "published" },
      "admin",
    );
    await couponRepository.save(
      { ...freshCoupon(), code: "HELLO", name: "쿠폰", value: 1000 },
      "admin",
    );
    const home = await storefront.find();
    expect(home.menus).toEqual({
      events: true,
      articles: true,
      notices: true,
      faqs: true,
      coupons: true,
    });
    expect(home.sections).toMatchObject([
      { type: "events", events: [{ title: "진행 중" }] },
      { type: "articles", articles: [{ title: "글" }] },
    ]);
  });
  it("띠 안내는 켜져 있고 기간 안인 것만 순서대로 나온다", async () => {
    const now = Date.now();
    const line = (text: string, change = {}) => ({
      text,
      href: "",
      startsAt: null,
      endsAt: null,
      enabled: true,
      ...change,
    });
    await adminStorefront.save({
      ...storefrontDocument(null),
      announcements: [
        line("무료배송", { href: "/notices" }),
        line("예정", { startsAt: now + 60_000 }),
        line("끝", { endsAt: now - 1 }),
        line("꺼짐", { enabled: false }),
        line("진행", { startsAt: now - 1, endsAt: now + 60_000 }),
      ],
    });
    expect((await storefront.find()).announcements).toEqual([
      { text: "무료배송", href: "/notices" },
      { text: "진행", href: "" },
    ]);
    await expect(
      adminStorefront.save({
        ...storefrontDocument(null),
        announcements: [line("밖으로", { href: "https://example.test" })],
      }),
    ).rejects.toThrow("내부 주소");
  });
});

it("주문이 있는 쇼핑몰에 새 표를 더해도 옛 주문의 금액이 그대로다", async () => {
  const files = readdirSync("migrations")
    .filter((name) => name.endsWith(".sql"))
    .sort();
  const added = files.findIndex((name) => name.includes("operating_content"));
  const sql = (name: string) =>
    readFileSync(`migrations/${name}`, "utf8").split(
      "--> statement-breakpoint",
    );
  // 새 표는 더하기만 한다. 기존 표를 다시 만들거나 지우지 않는다.
  for (const statement of sql(files[added]))
    expect(statement.trim()).toMatch(
      /^(CREATE (TABLE|INDEX|UNIQUE INDEX)|ALTER TABLE `\w+` ADD )/,
    );
  const client = createClient({ url: ":memory:" });
  for (const name of files.slice(0, added))
    for (const statement of sql(name)) await client.execute(statement);
  await client.execute(
    "INSERT INTO app_auth__user (id, name, email, emailVerified, createdAt, updatedAt) VALUES ('u', 'n', 'e', 1, 1, 1)",
  );
  await client.execute(
    "INSERT INTO orders (id, number, customer_id, request_key, status, payment_status, fulfillment_status, subtotal, shipping_fee, total, shipping_address, customer_email, expires_at, created_at, updated_at) VALUES ('o', 'n', 'u', 'r', 'confirmed', 'paid', 'delivered', 40000, 3000, 43000, '{}', '', 1, 1, 1)",
  );
  const before = (await client.execute("SELECT * FROM orders")).rows[0];
  for (const statement of sql(files[added])) await client.execute(statement);
  const after = (await client.execute("SELECT * FROM orders")).rows[0];
  expect({ ...after }).toMatchObject({ ...before });
  expect(after).toMatchObject({ discount: 0, coupon_claim_id: null });
  client.close();
});
