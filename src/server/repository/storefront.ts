import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/server/db";
import { storefrontContent } from "@/server/db/schema";
import type { StorefrontDocument } from "@/lib/storefront";
import { ensureUploaded, stamp, updated } from "./commerce-support";
import { uuid } from "./id";

export async function find() {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(storefrontContent)
    .where(
      and(
        eq(storefrontContent.slug, "home"),
        isNull(storefrontContent.deletedAt),
      ),
    );
  return row?.content ?? null;
}
export async function save(input: StorefrontDocument) {
  const db = await getDb();
  await ensureUploaded(db, [
    ...input.banners.map((banner) => banner.image),
    ...input.sections.flatMap((section) => section.image ?? []),
  ]);
  // 옛 `collections` 는 `sections` 로 옮겨 적는다.
  await db
    .insert(storefrontContent)
    .values({
      id: uuid(),
      slug: "home",
      content: JSON.stringify(input),
      ...stamp(),
    })
    .onConflictDoUpdate({
      target: storefrontContent.slug,
      set: { content: JSON.stringify(input), ...updated(), deletedAt: null },
    });
}
