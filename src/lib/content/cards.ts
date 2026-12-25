import {
  benefitLabel,
  conditionLabel,
  type CouponInput,
} from "@/lib/commerce";
import { kstDate } from "@/lib/kst";
import type { ArticleCard, ArticleInput } from "./article";
import type { EventCard, EventInput } from "./event";
import type { NoticeCard, NoticeInput } from "./notice";
import { periodLabel, phaseLabels, phaseOf } from "./period";

// 저장한 값을 손님 화면의 목록에 맞게 바꾼다. 실제 상점, 견본, 스토리북이 함께 쓴다.
const dateLabel = (time: number | null) => (time ? kstDate(new Date(time)) : "");

export function eventCard(
  event: Pick<
    EventInput,
    | "slug"
    | "title"
    | "summary"
    | "image"
    | "mobileImage"
    | "startsAt"
    | "endsAt"
  >,
): EventCard {
  const phase = phaseOf(event);
  return {
    slug: event.slug,
    title: event.title,
    summary: event.summary,
    image: event.image,
    mobileImage: event.mobileImage,
    phase,
    phaseLabel: phaseLabels[phase],
    periodLabel: periodLabel(event),
  };
}
export const articleCard = (
  article: Pick<
    ArticleInput,
    "slug" | "title" | "summary" | "image" | "publishedAt"
  >,
): ArticleCard => ({
  slug: article.slug,
  title: article.title,
  summary: article.summary,
  image: article.image,
  dateLabel: dateLabel(article.publishedAt),
});
export const noticeCard = (
  notice: Pick<NoticeInput, "title" | "pinned" | "publishedAt"> & {
    id: string;
  },
): NoticeCard => ({
  id: notice.id,
  title: notice.title,
  pinned: notice.pinned,
  dateLabel: dateLabel(notice.publishedAt),
});
export const couponLabels = (
  coupon: Pick<
    CouponInput,
    | "name"
    | "type"
    | "value"
    | "minAmount"
    | "maxDiscount"
    | "productIds"
    | "startsAt"
    | "endsAt"
  >,
) => ({
  name: coupon.name,
  benefitLabel: benefitLabel(coupon),
  conditionLabel: conditionLabel(coupon),
  periodLabel: periodLabel(coupon),
});
