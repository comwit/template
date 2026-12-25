import { existsSync, readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { productDetailSchema } from "@/lib/commerce";
import {
  sampleCart,
  sampleCatalog,
  sampleData,
  sampleOrders,
} from "@/lib/sample-shop";
import { SETUP_PROMPT } from "@/lib/setup-prompt";
import { samplePhotos } from "../scripts/seed/catalog";

vi.mock("@/server/repository", () => ({}));

function browser(blocked = false) {
  const saved = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem(key: string, value: string) {
      if (blocked) throw new Error("storage is blocked");
      saved.set(key, value);
    },
  };
  vi.stubGlobal("window", { localStorage });
  vi.stubGlobal("localStorage", localStorage);
}
beforeEach(() => browser());
afterEach(() => vi.unstubAllGlobals());

const { products, categories, home } = sampleData;

it("links every banner, section, category and swatch to something that exists", async () => {
  const links = [
    "/products",
    ...categories.map((category) => "/products?category=" + category.id),
    ...products.map((product) => "/products/" + product.id),
  ];
  for (const banner of home.banners) expect(links).toContain(banner.href);
  for (const section of home.sections)
    if (section.type === "products")
      expect(section.products.length).toBeGreaterThan(0);
  for (const category of categories)
    expect(products.some((p) => p.categoryId === category.id)).toBe(true);
  for (const product of products) {
    const values = product.skus.flatMap((sku) =>
      sku.options.map((option) => option.value),
    );
    for (const { value, image } of product.detail.swatches) {
      expect(values).toContain(value);
      if (image) expect(product.images.map((i) => i.url)).toContain(image);
    }
  }
  expect(new Set(products.map((p) => p.slug)).size).toBe(products.length);
});

it("has every picture file and stays inside the limits of the admin form", () => {
  for (const file of Object.values(samplePhotos()))
    expect(existsSync(file), file).toBe(true);
  const absolute = JSON.stringify(products.map((p) => p.detail)).replaceAll(
    '"/sample/',
    '"https://assets.invalid/',
  );
  for (const detail of JSON.parse(absolute))
    expect(productDetailSchema.parse(detail)).toEqual(detail);
});

it("filters by category and searches names without spaces", async () => {
  const find = async (search: string, categoryId?: string) =>
    (
      await sampleCatalog.findAll(
        { search, categoryId, status: "" },
        { page: 1, limit: 50 },
      )
    ).items;
  const [first] = products;
  expect((await find(first.name.replaceAll(" ", ""))).map((p) => p.id)).toEqual(
    [first.id],
  );
  expect(await find("", first.categoryId!)).toEqual(
    products.filter((p) => p.categoryId === first.categoryId),
  );
  expect(await sampleCatalog.find("없는 상품")).toBeNull();
});

it.each([
  ["saved", false],
  ["blocked", true],
])(
  "keeps the cart and orders in the browser when storage is %s",
  async (_name, blocked) => {
    browser(blocked);
    await sampleCart.setQuantity(products[0].skus[0].id, 2);
    const cart = await sampleCart.find();
    expect(cart.items).toMatchObject([
      { productId: products[0].id, quantity: 2, purchasable: true },
    ]);
    expect(cart.total).toBe(cart.subtotal + cart.shippingFee);
    await expect(
      sampleCart.setQuantity(products[0].skus[0].id, 1000),
    ).rejects.toThrow("까지 담을 수 있어요");

    const id = await sampleOrders.place();
    expect((await sampleCart.find()).items).toEqual([]);
    expect(await sampleOrders.find(id)).toMatchObject({
      total: cart.total,
      paymentLabel: "결제 없음",
      items: [{ name: products[0].name, quantity: 2 }],
    });
    await expect(sampleOrders.place()).rejects.toThrow("장바구니");
  },
);

it("shows the same setup message in the admin guide, README and AGENTS", () => {
  for (const file of ["README.md", "AGENTS.md"]) {
    // 인용 표시와 들여쓰기만 떼고 줄까지 비교한다.
    const text = readFileSync(file, "utf8").replaceAll(/^ *> ?/gm, "");
    expect(text, file).toContain(SETUP_PROMPT);
  }
  // 작업 화면의 입력칸에 그대로 들어간다. 채울 빈칸이 줄마다 하나씩 있어야 한다.
  expect(SETUP_PROMPT.length).toBeLessThanOrEqual(1000);
  const blanks = SETUP_PROMPT.split("\n").filter((line) => line.endsWith(":"));
  expect(blanks.length).toBeGreaterThanOrEqual(5);
  expect(blanks.length).toBeLessThanOrEqual(8);
});
