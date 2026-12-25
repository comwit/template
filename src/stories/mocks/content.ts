import {
  articleCard,
  couponLabels,
  eventCard,
  noticeCard,
  phaseLabels,
  phaseOf,
  type ArticleInput,
  type ArticleRow,
  type EventInput,
  type EventRow,
  type FaqInput,
  type FaqRow,
  type NoticeInput,
  type NoticeRow,
  type ReviewRow,
} from "@/lib/content";
import type { CouponInput, CouponRow } from "@/lib/commerce";
import type { MockData } from "./data";

type Saved<T> = T & { id: string };
/** 스토리에서 관리자와 손님 API 가 함께 쓰는 운영 콘텐츠. */
export type MockContent = {
  coupons: Saved<CouponInput>[];
  claims: { id: string; couponId: string; used: boolean }[];
  events: Saved<EventInput>[];
  articles: Saved<ArticleInput>[];
  notices: Saved<NoticeInput>[];
  faqs: Saved<FaqInput>[];
  reviews: ReviewRow[];
};
export const emptyContent = (): MockContent => ({
  coupons: [],
  claims: [],
  events: [],
  articles: [],
  notices: [],
  faqs: [],
  reviews: [],
});

const published = (item: {
  status: "draft" | "published";
  publishedAt: number | null;
}) =>
  item.status === "draft"
    ? ({ status: "draft", statusLabel: "초안" } as const)
    : item.publishedAt && item.publishedAt > Date.now()
      ? ({ status: "scheduled", statusLabel: "예약" } as const)
      : ({ status: "published", statusLabel: "공개" } as const);

export const eventRow = (event: Saved<EventInput>): EventRow => {
  const card = eventCard(event);
  return {
    ...card,
    id: event.id,
    status: event.status === "draft" ? "draft" : card.phase,
    statusLabel: event.status === "draft" ? "초안" : card.phaseLabel,
  };
};
export const articleRow = (article: Saved<ArticleInput>): ArticleRow => ({
  ...articleCard(article),
  id: article.id,
  ...published(article),
});
export const noticeRow = (notice: Saved<NoticeInput>): NoticeRow => ({
  ...noticeCard(notice),
  ...published(notice),
});
export const faqRow = (faq: Saved<FaqInput>): FaqRow => ({
  ...faq,
  statusLabel: faq.status === "draft" ? "초안" : "공개",
});
export const couponRow = (coupon: Saved<CouponInput>): CouponRow => {
  const phase = phaseOf(coupon);
  return {
    id: coupon.id,
    code: coupon.code,
    ...couponLabels(coupon),
    issuedLabel: "0장",
    status: coupon.active ? phase : "stopped",
    statusLabel: coupon.active ? phaseLabels[phase] : "중지",
  };
};
export const couponView = (db: MockData, coupon: Saved<CouponInput>) => {
  const claimed = db.content.claims.some((item) => item.couponId === coupon.id);
  return {
    id: coupon.id,
    ...couponLabels(coupon),
    claimable: !claimed,
    stateLabel: claimed ? "받았어요" : "쿠폰 받기",
  };
};
/** 손님에게 보이는 이벤트. 초안과 시작 전 이벤트는 뺀다. */
export const visibleEvents = (db: MockData) =>
  db.content.events.filter((event) =>
    ["open", "ended"].includes(eventRow(event).status),
  );
export const visibleArticles = (db: MockData) =>
  db.content.articles.filter((item) => published(item).status === "published");
export const visibleNotices = (db: MockData) =>
  db.content.notices.filter((item) => published(item).status === "published");
export const openCoupons = (db: MockData) =>
  db.content.coupons.filter(
    (coupon) => coupon.active && phaseOf(coupon) === "open",
  );
export const productMap = (db: MockData) =>
  new Map(
    db.products
      .filter((product) => product.status === "active")
      .map((product) => [product.id, product]),
  );
/** 있으면 바꾸고 없으면 맨 앞에 넣는다. */
export function put<T extends { id: string }>(
  items: T[],
  input: Omit<T, "id"> & { id?: string },
) {
  const saved = { ...input, id: input.id ?? crypto.randomUUID() } as T;
  const index = items.findIndex((item) => item.id === saved.id);
  if (index < 0) items.unshift(saved);
  else items[index] = saved;
  return saved.id;
}
export const drop = (items: { id: string }[], id: string) => {
  const index = items.findIndex((item) => item.id === id);
  if (index >= 0) items.splice(index, 1);
};
