import "server-only";
import { kstDate } from "@/lib/kst";
import {
  formatMoney,
  formatOptions,
  type CouponClaimView,
  type CouponInput,
  type CouponRow,
  type CouponView,
  type ProductView,
  type SkuOption,
} from "@/lib/commerce";
import {
  articleCard,
  attributeLabel,
  blockProductIds,
  contentBody,
  couponLabels,
  eventCard,
  noticeCard,
  phaseLabels,
  viewBlocks,
  type ArticleCard,
  type ArticleInput,
  type ArticleRow,
  type EventCard,
  type EventInput,
  type EventRow,
  type FaqRow,
  type NoticeCard,
  type NoticeInput,
  type NoticeRow,
  type ReviewRow,
  type ReviewSummary,
  type ReviewView,
} from "@/lib/content";
import type { ImageAsset } from "@/lib/image";
import type {
  articles,
  coupons,
  events,
  faqs,
  notices,
} from "@/server/db/schema";
import {
  catalogRepository,
  couponRepository,
  type reviewRepository,
} from "@/server/repository";
import { presentProduct } from "./presenters";

type Row<T extends { $inferSelect: unknown }> = T["$inferSelect"];
const picture = (raw: string) => JSON.parse(raw) as ImageAsset;
const time = (date: Date | null) => date?.getTime() ?? null;
const periodOf = (row: { startsAt: Date | null; endsAt: Date | null }) => ({
  startsAt: time(row.startsAt),
  endsAt: time(row.endsAt),
});
const body = (raw: string) => contentBody.parse(JSON.parse(raw));

export async function publicProducts(ids: string[]): Promise<ProductView[]> {
  return (await catalogRepository.findByIds(ids, true)).map(presentProduct);
}
/** 저장한 본문을 손님 화면에 맞게 바꾼다. 상품은 지금 값으로 채운다. */
export async function presentBody(raw: string) {
  const blocks = body(raw);
  const products = await publicProducts(blockProductIds(blocks));
  return viewBlocks(blocks, new Map(products.map((item) => [item.id, item])));
}

export const presentEvent = (row: Row<typeof events>): EventCard =>
  eventCard({
    ...row,
    image: picture(row.image),
    mobileImage: row.mobileImage ? picture(row.mobileImage) : null,
    ...periodOf(row),
  });
export function presentEventRow(row: Row<typeof events>): EventRow {
  const card = presentEvent(row);
  const draft = row.status === "draft";
  return {
    ...card,
    id: row.id,
    status: draft ? "draft" : card.phase,
    statusLabel: draft ? "초안" : card.phaseLabel,
  };
}
export const presentEventInput = (row: Row<typeof events>): EventInput => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  summary: row.summary,
  image: picture(row.image),
  mobileImage: row.mobileImage ? picture(row.mobileImage) : null,
  body: body(row.body),
  couponId: row.couponId,
  ...periodOf(row),
  status: row.status,
});

/** 공개 시각이 있는 글(매거진, 공지)의 상태. */
const publishing = (row: {
  status: "draft" | "published";
  publishedAt: Date | null;
}) =>
  row.status === "draft"
    ? ({ status: "draft", statusLabel: "초안" } as const)
    : row.publishedAt && row.publishedAt.getTime() > Date.now()
      ? ({ status: "scheduled", statusLabel: "예약" } as const)
      : ({ status: "published", statusLabel: "공개" } as const);

export const presentArticle = (row: Row<typeof articles>): ArticleCard =>
  articleCard({
    ...row,
    image: picture(row.image),
    publishedAt: time(row.publishedAt),
  });
export const presentArticleRow = (row: Row<typeof articles>): ArticleRow => ({
  ...presentArticle(row),
  id: row.id,
  ...publishing(row),
});
export const presentArticleInput = (
  row: Row<typeof articles>,
): ArticleInput => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  summary: row.summary,
  image: picture(row.image),
  body: body(row.body),
  status: row.status,
  publishedAt: time(row.publishedAt),
});

export const presentNotice = (row: Row<typeof notices>): NoticeCard =>
  noticeCard({ ...row, publishedAt: time(row.publishedAt) });
export const presentNoticeRow = (row: Row<typeof notices>): NoticeRow => ({
  ...presentNotice(row),
  ...publishing(row),
});
export const presentNoticeInput = (row: Row<typeof notices>): NoticeInput => ({
  id: row.id,
  title: row.title,
  content: row.content,
  pinned: row.pinned,
  status: row.status,
  publishedAt: time(row.publishedAt),
});
export const presentFaqRow = (row: Row<typeof faqs>): FaqRow => ({
  id: row.id,
  question: row.question,
  answer: row.answer,
  position: row.position,
  status: row.status,
  statusLabel: row.status === "draft" ? "초안" : "공개",
});

const labels = (coupon: Row<typeof coupons>) =>
  couponLabels({
    name: coupon.name,
    ...couponRepository.couponTerms(coupon),
    ...periodOf(coupon),
  });
export function presentCoupon({
  coupon,
  claimed,
}: Awaited<
  ReturnType<typeof couponRepository.findOffers>
>[number]): CouponView {
  const stateLabel =
    claimed >= coupon.perCustomerLimit
      ? "받았어요"
      : coupon.issueLimit !== null && coupon.issuedCount >= coupon.issueLimit
        ? "모두 나갔어요"
        : "";
  return {
    id: coupon.id,
    ...labels(coupon),
    claimable: !stateLabel,
    stateLabel: stateLabel || "쿠폰 받기",
  };
}
export function presentClaim(
  row: Awaited<ReturnType<typeof couponRepository.findClaims>>[number],
): CouponClaimView {
  const problem = couponRepository.claimProblem(row);
  return {
    id: row.claim.id,
    ...labels(row.coupon),
    usable: !problem,
    stateLabel:
      row.claim.status === "used"
        ? "사용 완료"
        : row.claim.status === "held"
          ? "결제 중"
          : problem
            ? "기간 종료"
            : "사용 가능",
  };
}
export function presentCouponRow(coupon: Row<typeof coupons>): CouponRow {
  const phase = couponRepository.couponPhase(coupon);
  return {
    id: coupon.id,
    code: coupon.code,
    ...labels(coupon),
    issuedLabel:
      coupon.issuedCount.toLocaleString("ko-KR") +
      (coupon.issueLimit === null
        ? "장"
        : ` / ${coupon.issueLimit.toLocaleString("ko-KR")}장`),
    status: coupon.active ? phase : "stopped",
    statusLabel: coupon.active ? phaseLabels[phase] : "중지",
  };
}
export const presentCouponInput = (
  coupon: Row<typeof coupons>,
): CouponInput => ({
  id: coupon.id,
  code: coupon.code,
  name: coupon.name,
  type: coupon.type,
  value: coupon.value,
  minAmount: coupon.minAmount,
  maxDiscount: coupon.maxDiscount,
  productIds: JSON.parse(coupon.productIds),
  ...periodOf(coupon),
  issueLimit: coupon.issueLimit,
  perCustomerLimit: coupon.perCustomerLimit,
  active: coupon.active,
});
export const discountLabel = (discount: number) => `-${formatMoney(discount)}`;

/** 이름은 첫 글자만 보여 준다. */
const maskedName = (name: string | null) => {
  const [first = "손", ...rest] = [...(name ?? "").trim()];
  return first + "*".repeat(Math.max(1, Math.min(rest.length, 3)));
};
type StoredReview = Awaited<
  ReturnType<typeof reviewRepository.findAll>
>["items"][number];
export const presentReview = ({
  review,
  productName,
  options,
  author,
}: StoredReview): ReviewView => ({
  id: review.id,
  productId: review.productId,
  productName,
  author: maskedName(author),
  rating: review.rating,
  content: review.content,
  images: JSON.parse(review.images) as ImageAsset[],
  attributes: (
    JSON.parse(review.attributes) as { name: string; value: string }[]
  ).map(({ name, value }) => ({ name, value: attributeLabel(name, value) })),
  optionLabel: formatOptions(JSON.parse(options) as SkuOption[]),
  dateLabel: kstDate(review.createdAt),
  reply: review.adminReply,
});
export const presentReviewRow = (row: StoredReview): ReviewRow => ({
  ...presentReview(row),
  status: row.review.status,
  statusLabel: row.review.status === "hidden" ? "숨김" : "공개",
  featured: row.review.featured,
});
export const presentReviewSummary = (
  row: Awaited<ReturnType<typeof reviewRepository.summary>>,
): ReviewSummary => ({ ...row, averageLabel: row.average.toFixed(1) });
