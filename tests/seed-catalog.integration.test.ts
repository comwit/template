import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { v7 as uuid } from "uuid";
import type { Database } from "@/server/db";
import * as schema from "@/server/db/schema";
import { sampleData, sampleEvents } from "@/lib/sample-shop";
import { sampleContentProducts } from "@/lib/sample-shop/content";
import { sampleContent } from "@/lib/sample-shop/content-items";

const context = vi.hoisted(() => ({ db: null as Database | null }));
vi.mock("@/server/db", () => ({ getDb: async () => context.db! }));
vi.mock("@/server/config", async () => ({
  config: {
    SHOP_NAME: (await import("@/lib/shop-info")).shopInfo.name,
    COMWIT_STORAGE_PUBLIC_BASE_URL: "https://assets.invalid",
  },
}));
vi.mock("@/lib/utils", () => ({ createAction: (fn: unknown) => fn }));
vi.mock("@/server/auth", () => ({ currentCustomer: async () => null }));
vi.mock("@/server/commerce", async () => ({
  ...(await import("@/server/commerce/presenters")),
  ...(await import("@/server/commerce/content")),
  commerceAction: (work: () => unknown) => work(),
}));
import { samplePhotos, seedCatalog } from "../scripts/seed/catalog";
import {
  catalogRepository,
  couponRepository,
  eventRepository,
  faqRepository,
  noticeRepository,
  storefrontRepository,
} from "@/server/repository";
import { presentProduct } from "@/server/commerce/presenters";
import { find } from "@/services/app/api/storefront/actions/find";
import { find as findEvent } from "@/services/app/api/events/actions/find";
import { storefrontDocument } from "@/lib/storefront";

let dir: string;
let client: Client;
beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), "shop-seed-test-"));
  client = createClient({ url: `file:${join(dir, "db.sqlite")}` });
  context.db = drizzle(client, { schema }) as unknown as Database;
  await migrate(context.db, { migrationsFolder: "./migrations" });
});
afterEach(() => {
  client.close();
  rmSync(dir, { recursive: true, force: true });
});

const STORED = "https://assets.invalid/products/";
/** 업로드를 마친 상태: media_assets 가 ready 여야 저장 검증을 통과한다. */
async function uploaded() {
  const photos: Record<string, { url: string; width: number; height: number }> =
    {};
  for (const url of Object.keys(samplePhotos())) {
    const storageKey = "products" + url.replace("/sample", "");
    photos[url] = {
      url: "https://assets.invalid/" + storageKey,
      width: 900,
      height: 900,
    };
    await context.db!.insert(schema.mediaAssets).values({
      id: uuid(),
      storageKey,
      status: "ready",
      image: JSON.stringify(photos[url]),
      ownerId: "sample-seed",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }
  return photos;
}
const content = sampleContent();
const contentCount =
  content.coupons.length +
  content.events.length +
  content.articles.length +
  content.notices.length +
  content.faqs.length;
/** id, 사진 주소와 크기처럼 옮기면 달라지는 값을 견본의 값으로 되돌려 나머지를 통째로 비교한다. */
async function visible(view: unknown) {
  const slugs = new Map<string, string>();
  for (const { id, slug } of await catalogRepository.findCategories())
    slugs.set(id, slug);
  for (const { id, slug, skus } of await allProducts()) {
    slugs.set(id, slug);
    for (const sku of skus) slugs.set(sku.id, sku.code);
  }
  // 견본에서는 쿠폰 코드가 곧 id 다.
  const coupons = await couponRepository.findAll(
    { search: "", status: "" },
    { page: 1, limit: 100 },
  );
  for (const { id, code } of coupons.items) slugs.set(id, code);
  let text = JSON.stringify(view).replaceAll(STORED, "/sample/");
  for (const [id, slug] of slugs) text = text.replaceAll(id, slug);
  return JSON.parse(text, (key, value) =>
    ["width", "height", "createdLabel"].includes(key) ? undefined : value,
  );
}
const allProducts = async () =>
  (
    await catalogRepository.findAll(
      { search: "", status: "" },
      { page: 1, limit: 100 },
      true,
    )
  ).items;

it("shows no sample content in a connected shop until the owner copies it", async () => {
  const before = await find();
  expect(before.sections).toEqual([]);
  expect(before.announcements).toEqual([]);
  expect(Object.values(before.menus)).toEqual([false, false, false, false, false]);
  for (const { slug } of content.events) expect(await findEvent(slug)).toBeNull();
});

it("moves the whole sample shop so the live screens show the same content", async () => {
  const { products, home } = sampleData;
  expect(await seedCatalog(await uploaded())).toEqual({
    added: products.length,
    homeKept: false,
    contentAdded: contentCount,
  });
  // 배너, 구역과 순서, 카테고리, 이벤트, 메뉴, 상세페이지, 가격, 재고, 연결 주소까지 모두 같아야 한다.
  expect(await visible(await find())).toEqual(await visible(home));
  expect(await visible((await allProducts()).map(presentProduct))).toEqual(
    await visible(products),
  );
  // 옮긴 홈을 관리자에서 그대로 다시 저장할 수 있어야 한다.
  const saved = storefrontDocument(await storefrontRepository.find());
  // 견본에 없는 매거진과 리뷰 구역도 넣어 두어, 글을 올리면 바로 나온다.
  expect(saved.sections.map((section) => section.type)).toEqual([
    ...home.sections.map((section) => section.type),
    "articles",
    "reviews",
  ]);
  await expect(storefrontRepository.save(saved)).resolves.toBeUndefined();
});

it("keeps the owner's edits, category photos and stock when it runs again", async () => {
  const photos = await uploaded();
  await seedCatalog(photos);
  const [product] = await allProducts();
  const { id, slug, name } = (await catalogRepository.findCategories())[0];
  await catalogRepository.save(
    { ...presentProduct(product), name: "주인이 고친 상품" },
    "owner",
  );
  // 사진을 보내지 않으면 저장된 사진을 그대로 둔다.
  await catalogRepository.saveCategory({ id, slug, name: name + "!" }, "owner");

  expect(await seedCatalog(photos)).toEqual({
    added: 0,
    homeKept: true,
    contentAdded: 0,
  });
  const [edited] = await allProducts();
  expect(edited.name).toBe("주인이 고친 상품");
  expect(edited.skus.map((sku) => sku.onHand)).toEqual(
    product.skus.map((sku) => sku.onHand),
  );
  const [category] = await catalogRepository.findCategories();
  expect(category).toMatchObject({ name: name + "!" });
  expect(category.image).toContain(STORED);
});

it("refuses a detail page picture that was not uploaded", async () => {
  await seedCatalog(await uploaded());
  const [product] = await allProducts();
  const view = presentProduct(product);
  const image = { url: STORED + "elsewhere.webp", width: 1, height: 1 };
  await expect(
    catalogRepository.save(
      {
        ...view,
        detail: { ...view.detail, scenes: [{ image, title: "", text: "" }] },
      },
      "owner",
    ),
  ).rejects.toThrow("검증이 완료된 이미지");
});

it("moves events with their products, photos and coupon, and never brings back what the owner changed", async () => {
  const all = { search: "", status: "" };
  const page = { page: 1, limit: 100 };
  // 견본 본문과 쿠폰이 가리키는 상품은 모두 견본에 있다.
  const slugs = sampleData.products.map((product) => product.slug);
  expect(
    sampleContentProducts().filter((slug) => !slugs.includes(slug)),
  ).toEqual([]);

  const photos = await uploaded();
  await seedCatalog(photos);
  for (const { slug } of content.events)
    expect(await visible(await findEvent(slug))).toEqual(
      await visible(await sampleEvents.find(slug)),
    );

  const [event] = (await eventRepository.findAll(all, page)).items;
  await eventRepository.remove(event.id, "owner");
  const [notice] = (await noticeRepository.findAll(all, page)).items;
  await noticeRepository.save(
    {
      id: notice.id,
      title: "주인이 고친 공지",
      content: "",
      pinned: false,
      status: "draft",
      publishedAt: null,
    },
    "owner",
  );
  expect((await seedCatalog(photos)).contentAdded).toBe(0);
  expect((await eventRepository.findAll(all, page)).total).toBe(
    content.events.length - 1,
  );
  const notices = await noticeRepository.findAll(all, page);
  expect(notices.total).toBe(content.notices.length);
  expect(notices.items[0].title).toBe("주인이 고친 공지");
  expect((await faqRepository.findAll(all, page)).total).toBe(
    content.faqs.length,
  );
  expect((await couponRepository.findAll(all, page)).total).toBe(
    content.coupons.length,
  );
});
