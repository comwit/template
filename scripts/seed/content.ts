import "server-only";
import { eq } from "drizzle-orm";
import { blockImages, type ContentBlock } from "../../src/lib/content";
import type { ImageAsset } from "../../src/lib/image";
import { sampleContent } from "../../src/lib/sample-shop/content-items";
import { getDb } from "../../src/server/db";
import { auditLogs } from "../../src/server/db/schema";
import {
  articleRepository,
  couponRepository,
  eventRepository,
  faqRepository,
  noticeRepository,
} from "../../src/server/repository";
import { atomic } from "../../src/server/repository/atomic";
import { audit } from "../../src/server/repository/commerce-support";

const ACTION = "content.seeded";

/** 견본 이벤트와 매거진이 쓰는 사진. */
export const contentImages = () => {
  const { events, articles } = sampleContent();
  return [
    ...events.flatMap((event) => [
      event.image,
      ...(event.mobileImage ? [event.mobileImage] : []),
      ...blockImages(event.body),
    ]),
    ...articles.flatMap((article) => [
      article.image,
      ...blockImages(article.body),
    ]),
  ];
};

/**
 * 견본 쿠폰, 이벤트, 매거진, 공지, 자주 묻는 것을 DB 로 옮긴다. 기간은 옮기는 날을 기준으로 잡는다.
 * 옮긴 것은 기록해 두어서, 다시 실행해도 주인이 고친 것을 덮거나 지운 것을 되살리지 않는다.
 */
export async function seedContent(
  photos: Record<string, ImageAsset>,
  productIds: ReadonlyMap<string, string>,
  owner: string,
) {
  const content = sampleContent();
  const db = await getDb();
  const seeded = new Map(
    (
      await db
        .select({ key: auditLogs.entityId, detail: auditLogs.detail })
        .from(auditLogs)
        .where(eq(auditLogs.action, ACTION))
    ).map((row) => [row.key, (JSON.parse(row.detail) as { id: string }).id]),
  );
  let added = 0;
  async function once(key: string, save: () => Promise<string>) {
    const known = seeded.get(key);
    if (known) return known;
    const id = await save();
    await atomic(async (tx, add) => {
      add(audit(tx, owner, ACTION, key, { id }));
    });
    added += 1;
    return id;
  }
  const photo = (image: ImageAsset) => photos[image.url];
  const products = (slugs: string[]) =>
    slugs.flatMap((slug) => productIds.get(slug) ?? []);
  const body = (blocks: ContentBlock[]) =>
    blocks.map((block) =>
      block.type === "image"
        ? { ...block, image: photo(block.image) }
        : block.type === "products"
          ? { ...block, productIds: products(block.productIds) }
          : block,
    );

  const coupons = new Map<string, string>();
  // 관리자 목록은 최근 순이라 뒤에서부터 넣어 견본과 같은 순서로 보이게 한다.
  for (const { id: code, ...coupon } of content.coupons.toReversed())
    coupons.set(
      code,
      await once(`coupons:${code}`, () =>
        couponRepository.save(
          { ...coupon, productIds: products(coupon.productIds) },
          owner,
        ),
      ),
    );
  for (const event of content.events.toReversed())
    await once(`events:${event.slug}`, () =>
      eventRepository.save(
        {
          ...event,
          image: photo(event.image),
          mobileImage: event.mobileImage && photo(event.mobileImage),
          body: body(event.body),
          couponId: coupons.get(event.couponId ?? "") ?? null,
        },
        owner,
      ),
    );
  for (const article of content.articles.toReversed())
    await once(`articles:${article.slug}`, () =>
      articleRepository.save(
        { ...article, image: photo(article.image), body: body(article.body) },
        owner,
      ),
    );
  for (const { id, ...notice } of content.notices.toReversed())
    await once(`notices:${id}`, () => noticeRepository.save(notice, owner));
  for (const { id, ...faq } of content.faqs)
    await once(`faqs:${id}`, () => faqRepository.save(faq, owner));
  return added;
}
