import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import type { ImageAsset } from "@/lib/image";
import { config } from "@/server/config";
import type { Database } from "@/server/db";
import { auditLogs, mediaAssets } from "@/server/db/schema";
import { uuid } from "./id";
import type { PageRequest, Pageable } from "./types";

export type Executor =
  Database | Parameters<Parameters<Database["transaction"]>[0]>[0];
export class CommerceError extends Error {
  constructor(
    message: string,
    public readonly code = "INVALID_OPERATION",
  ) {
    super(message);
    this.name = "CommerceError";
  }
}
export function ensure(
  condition: unknown,
  message: string,
  code?: string,
): asserts condition {
  if (!condition) throw new CommerceError(message, code);
}
/**
 * 이 가게 저장소에 올려 검증을 마친 이미지인지 본다. 바깥 주소나 바꿔 쓴 크기는 저장하지 않는다.
 * `ownerId` 를 주면 그 사람이 올린 것만 받는다.
 */
export async function ensureUploaded(
  db: Executor,
  images: ImageAsset[],
  ownerId?: string,
) {
  const base = config.COMWIT_STORAGE_PUBLIC_BASE_URL?.replace(/\/$/, "");
  for (const image of images) {
    ensure(
      base && image.url.startsWith(`${base}/products/`),
      "업로드한 이미지만 사용할 수 있습니다.",
    );
    const [asset] = await db
      .select()
      .from(mediaAssets)
      .where(
        and(
          eq(
            mediaAssets.storageKey,
            decodeURIComponent(image.url.slice(base.length + 1)),
          ),
          eq(mediaAssets.status, "ready"),
          isNull(mediaAssets.deletedAt),
          ownerId ? eq(mediaAssets.ownerId, ownerId) : undefined,
        ),
      );
    ensure(
      asset?.image === JSON.stringify(image),
      "검증이 완료된 이미지를 선택해주세요.",
    );
  }
}
export const stamp = () => {
  const now = new Date();
  return { createdAt: now, updatedAt: now, deletedAt: null };
};
export const updated = () => ({ updatedAt: new Date() });
export const paginate = <T>(
  items: T[],
  total: number,
  pageable: PageRequest,
): Pageable<T> => ({
  items,
  total,
  ...pageable,
  totalPages: Math.ceil(total / pageable.limit),
});
export const offset = (page: PageRequest) => (page.page - 1) * page.limit;
export function audit(
  db: Executor,
  actorId: string,
  action: string,
  entityId: string,
  detail: Record<string, unknown> = {},
) {
  return db.insert(auditLogs).values({
    id: uuid(),
    actorId,
    action,
    entityId,
    detail: JSON.stringify(detail),
    ...stamp(),
  });
}
export function shopSettings() {
  const parsed = z
    .object({
      shippingFee: z.coerce.number().int().min(0).max(1_000_000),
      freeShippingThreshold: z.coerce.number().int().min(0).max(1_000_000_000),
      reservationMinutes: z.coerce.number().int().min(5).max(120),
      mode: z.enum(["test", "live"]),
    })
    .safeParse({
      shippingFee: config.SHOP_SHIPPING_FEE,
      freeShippingThreshold: config.SHOP_FREE_SHIPPING_THRESHOLD,
      reservationMinutes: config.STOCK_RESERVATION_MINUTES,
      mode: config.PAYMENT_MODE,
    });
  ensure(parsed.success, "쇼핑몰 환경설정을 확인해주세요.", "CONFIGURATION");
  return { ...parsed.data, name: config.SHOP_NAME };
}
