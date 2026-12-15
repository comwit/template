import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/server/db";
import { storefrontContent, mediaAssets } from "@/server/db/schema";
import { config } from "@/server/config";
import type { StorefrontInput } from "@/lib/storefront";
import { ensure, stamp, updated } from "./commerce-support";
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
  for (const banner of input.banners) {
    const base = config.COMWIT_STORAGE_PUBLIC_BASE_URL?.replace(/\/$/, "");
    ensure(
      base && banner.image.url.startsWith(`${base}/products/`),
      "업로드한 배너 이미지만 사용할 수 있습니다.",
    );
    const key = decodeURIComponent(banner.image.url.slice(base.length + 1));
    const [asset] = await db
      .select()
      .from(mediaAssets)
      .where(
        and(
          eq(mediaAssets.storageKey, key),
          eq(mediaAssets.status, "ready"),
          isNull(mediaAssets.deletedAt),
        ),
      );
    ensure(
      asset?.image === JSON.stringify(banner.image),
      "검증이 완료된 배너 이미지를 선택해주세요.",
    );
  }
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
