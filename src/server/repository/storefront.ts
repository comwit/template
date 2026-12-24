import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/server/db";
import { storefrontContent } from "@/server/db/schema";
import type { StorefrontInput } from "@/lib/storefront";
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
export async function save(input: StorefrontInput) {
  const db = await getDb();
  await ensureUploaded(db, [
    ...input.banners.map((banner) => banner.image),
    ...input.collections.flatMap((section) => section.image ?? []),
  ]);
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
