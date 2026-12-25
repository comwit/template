import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { v7 as uuid } from "uuid";
import type { Database } from "@/server/db";
import * as schema from "@/server/db/schema";
import type { ImageAsset } from "@/lib/image";

export const ASSETS = "https://assets.invalid";
/** 테스트마다 새로 만드는 임시 DB. 실제 DB 나 외부 서비스에는 닿지 않는다. */
export async function openTestDb() {
  const directory = mkdtempSync(join(tmpdir(), "shop-content-"));
  const client = createClient({ url: `file:${join(directory, "db.sqlite")}` });
  const db = drizzle(client, { schema }) as unknown as Database;
  await migrate(db as never, { migrationsFolder: "./migrations" });
  return {
    db,
    close() {
      client.close();
      rmSync(directory, { recursive: true, force: true });
    },
  };
}
export async function addCustomer(db: Database, name = "김손님") {
  const id = uuid();
  const customer = { id, email: `${id}@example.test` };
  const now = new Date();
  await db.insert(schema.appAuthUser).values({
    ...customer,
    name,
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  return customer;
}
/** 업로드와 검증을 마친 사진. */
export async function addPhoto(db: Database, name: string, ownerId = "admin") {
  const image: ImageAsset = {
    url: `${ASSETS}/products/${name}.webp`,
    width: 1200,
    height: 800,
  };
  const now = new Date();
  await db.insert(schema.mediaAssets).values({
    id: uuid(),
    storageKey: `products/${name}.webp`,
    status: "ready",
    image: JSON.stringify(image),
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  return image;
}
