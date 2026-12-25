import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { v7 as uuid } from "uuid";
import { eq } from "drizzle-orm";
import type { Database } from "@/server/db";
import * as schema from "@/server/db/schema";
import {
  homeSection,
  storefrontDocument,
  storefrontSchema,
  type StorefrontDocument,
} from "@/lib/storefront";
const context = vi.hoisted(() => ({
  db: null as Database | null,
  admin: true,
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
}));
vi.mock("@/lib/utils", () => ({ createAction: (fn: unknown) => fn }));
vi.mock("@/server/commerce", async () => ({
  ...(await import("@/server/commerce/presenters")),
  ...(await import("@/server/commerce/content")),
  commerceAction: (work: () => unknown) => work(),
}));
import { find as adminFind } from "@/services/admin/api/storefront/actions/find";
import { save as adminSave } from "@/services/admin/api/storefront/actions/save";
import { find as publicFind } from "@/services/app/api/storefront/actions/find";
import { findAll } from "@/server/repository/catalog";
let dir: string;
let client: Client;
let productId: string;
let categoryId: string;
const image = {
  url: "https://assets.invalid/products/banner.webp",
  width: 1600,
  height: 800,
};
beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), "shop-content-test-"));
  client = createClient({ url: `file:${join(dir, "db.sqlite")}` });
  context.db = drizzle(client, { schema }) as unknown as Database;
  context.admin = true;
  await migrate(context.db, { migrationsFolder: "./migrations" });
  const now = new Date();
  productId = uuid();
  categoryId = uuid();
  await context.db
    .insert(schema.categories)
    .values({
      id: categoryId,
      name: "Category",
      slug: "category",
      createdAt: now,
      updatedAt: now,
    });
  await context.db
    .insert(schema.products)
    .values({
      id: productId,
      categoryId,
      name: "Product",
      slug: "product",
      status: "active",
      images: "[]",
      createdAt: now,
      updatedAt: now,
    });
  await context.db
    .insert(schema.mediaAssets)
    .values({
      id: uuid(),
      storageKey: "products/banner.webp",
      status: "ready",
      image: JSON.stringify(image),
      ownerId: "admin",
      createdAt: now,
      updatedAt: now,
    });
});
afterEach(() => {
  client.close();
  rmSync(dir, { recursive: true, force: true });
});
it("publishes administrator uploads, links and order from the persisted home document", async () => {
  const input: StorefrontDocument = {
    announcements: [],
    banners: [
      { image, alt: "First banner", href: "/products", enabled: true },
      { image, alt: "Second banner", href: "/cart", enabled: true },
    ],
    sections: [
      homeSection("products", {
        title: "Selected",
        productIds: [productId],
        image,
      }),
    ],
  };
  await adminSave(input);
  expect(await adminFind()).toEqual(input);
  const home = await publicFind();
  expect(home.banners.map((banner) => banner.alt)).toEqual([
    "First banner",
    "Second banner",
  ]);
  expect(home.sections).toMatchObject([
    {
      type: "products",
      title: "Selected",
      image,
      products: [{ id: productId }],
    },
  ]);
  expect(home.categories[0].id).toBe(categoryId);
  await adminSave({ ...input, banners: [...input.banners].reverse() });
  expect((await publicFind()).banners[0].href).toBe("/cart");
});
it("renders no artificial banner and removes disabled banners and unpublished collections", async () => {
  expect((await publicFind()).banners).toEqual([]);
  await adminSave({
    announcements: [],
    banners: [{ image, alt: "Hidden", href: "/products", enabled: false }],
    sections: [
      homeSection("products", { title: "Selected", productIds: [productId] }),
    ],
  });
  await context
    .db!.update(schema.products)
    .set({ status: "draft" })
    .where(eq(schema.products.id, productId));
  expect(await publicFind()).toMatchObject({ banners: [], sections: [] });
  await adminSave(storefrontDocument(null));
  expect(await adminFind()).toEqual(storefrontDocument(null));
});
it("protects editing, validates links and rejects an unverified upload without replacing saved content", async () => {
  context.admin = false;
  await expect(adminSave(storefrontDocument(null))).rejects.toThrow(
    "Unauthorized",
  );
  await expect(adminFind()).rejects.toThrow("Unauthorized");
  context.admin = true;
  for (const href of [
    "javascript:alert(1)",
    "//example.test",
    "/\\example.test",
  ])
    expect(
      storefrontSchema.safeParse({
        banners: [{ image, alt: "Banner", href, enabled: true }],
      }).success,
    ).toBe(false);
  await expect(
    adminSave({
      ...storefrontDocument(null),
      banners: [
        {
          image: {
            ...image,
            url: "https://assets.invalid/products/missing.webp",
          },
          alt: "Missing",
          href: "/products",
          enabled: true,
        },
      ],
    }),
  ).rejects.toThrow();
  await expect(
    adminSave({
      ...storefrontDocument(null),
      sections: [
        homeSection("products", {
          title: "Missing",
          productIds: [productId],
          image: {
            ...image,
            url: "https://assets.invalid/products/missing.webp",
          },
        }),
      ],
    }),
  ).rejects.toThrow();
  expect(await adminFind()).toEqual(storefrontDocument(null));
});
it("filters products by the selected real category on the server", async () => {
  expect(
    (
      await findAll(
        { search: "", status: "", categoryId },
        { page: 1, limit: 20 },
        true,
      )
    ).total,
  ).toBe(1);
  expect(
    (
      await findAll(
        { search: "", status: "", categoryId: uuid() },
        { page: 1, limit: 20 },
        true,
      )
    ).total,
  ).toBe(0);
});
