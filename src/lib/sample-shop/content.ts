import {
  couponCode,
  formatMoney,
  quoteCoupon,
  type CartView,
  type CouponChoice,
  type CouponInput,
  type ProductView,
} from "@/lib/commerce";
import {
  articleCard,
  blockProductIds,
  couponLabels,
  eventCard,
  noticeCard,
  phaseOf,
  viewBlocks,
  type ArticleInput,
  type EventInput,
  type FaqInput,
  type NoticeInput,
} from "@/lib/content";
import {
  openAnnouncements,
  type SectionView,
  type StorefrontInput,
  type StorefrontMenus,
} from "@/lib/storefront";
import type { ArticlesAPI } from "@/services/app/api/articles";
import type { CouponsAPI } from "@/services/app/api/coupons";
import type { EventsAPI } from "@/services/app/api/events";
import type { NoticesAPI } from "@/services/app/api/notices";
import type { ReviewsAPI } from "@/services/app/api/reviews";
import type { PageRequest, Pageable } from "@/server/repository/types";
import { read, write } from "./browser";
import { sampleContent } from "./content-items";

/**
 * 견본 이벤트, 쿠폰, 매거진, 공지. 내용은 `content-items.ts` 에 있고, 여기서는 실제 API 와 같은 모양으로 돌려준다.
 * 상품과 쿠폰은 id 대신 견본의 이름(`mug`, `HELLO3000`)으로 잇는다. 기간은 부를 때마다 오늘을 기준으로 계산한다.
 */
export type SampleContent = {
  announcements: StorefrontInput["announcements"];
  /** `id` 는 쿠폰 코드와 같다. */
  coupons: (CouponInput & { id: string })[];
  events: EventInput[];
  articles: ArticleInput[];
  /** `id` 는 주소에 쓰는 이름이다. */
  notices: (NoticeInput & { id: string })[];
  faqs: (FaqInput & { id: string })[];
};

const pageOf = <T>(items: T[], { page, limit }: PageRequest): Pageable<T> => ({
  items: items.slice((page - 1) * limit, page * limit),
  page,
  limit,
  total: items.length,
  totalPages: Math.ceil(items.length / limit),
});
// 받은 쿠폰은 이 브라우저에만 남는다.
const CLAIMS = "sample-shop:coupons";
type Claim = { id: string; used: boolean };
const claims = () => read<Claim[]>(CLAIMS, []);
/** 견본 주문에 쓴 쿠폰을 쓴 것으로 바꾼다. */
export const spendSampleCoupon = (id: string) =>
  write(
    CLAIMS,
    claims().map((claim) =>
      claim.id === id ? { ...claim, used: true } : claim,
    ),
  );
const offer = (coupon: SampleContent["coupons"][number]) => {
  const claimed = claims().some((claim) => claim.id === coupon.id);
  return {
    id: coupon.id,
    ...couponLabels(coupon),
    claimable: !claimed,
    stateLabel: claimed ? "받았어요" : "쿠폰 받기",
  };
};

/** 받은 쿠폰마다 지금 장바구니에서 얼마를 깎는지. 못 쓰면 이유를 함께 준다. */
export function sampleCouponChoices(
  lines: CartView["items"],
  shippingFee: number,
): CouponChoice[] {
  const { coupons } = sampleContent();
  return claims()
    .flatMap(({ id, used }) => {
      const coupon = coupons.find((item) => item.id === id);
      if (!coupon || used || phaseOf(coupon) !== "open") return [];
      const { discount, reason } = quoteCoupon(coupon, lines, shippingFee);
      return [
        {
          id,
          name: coupon.name,
          discount,
          discountLabel: `-${formatMoney(discount)}`,
          reason,
        },
      ];
    })
    .sort((a, b) => b.discount - a.discount);
}

/** 주문서의 `choices` 는 장바구니가 필요해서 `index.ts` 에서 붙인다. */
export const sampleCouponOffers: Omit<CouponsAPI, "choices"> = {
  offers: async () =>
    sampleContent()
      .coupons.filter((coupon) => phaseOf(coupon) === "open")
      .map(offer),
  async mine() {
    const { coupons } = sampleContent();
    return claims().flatMap(({ id, used }) => {
      const coupon = coupons.find((item) => item.id === id);
      if (!coupon) return [];
      const open = phaseOf(coupon) === "open";
      return [
        {
          id,
          ...couponLabels(coupon),
          usable: open && !used,
          stateLabel: used ? "사용 완료" : open ? "사용 가능" : "기간 종료",
        },
      ];
    });
  },
  async claim(request) {
    const id =
      "code" in request
        ? couponCode.safeParse(request.code).data
        : request.couponId;
    const coupon = sampleContent().coupons.find((item) => item.id === id);
    if (!coupon) throw new Error("쓸 수 없는 쿠폰이에요.");
    if (phaseOf(coupon) !== "open") throw new Error("기간이 끝난 쿠폰이에요.");
    if (claims().some((claim) => claim.id === id))
      throw new Error("이미 받은 쿠폰이에요.");
    write(CLAIMS, [{ id: coupon.id, used: false }, ...claims()]);
  },
};

/** 본문의 상품 이름을 상품으로 바꾸려면 견본 상품이 필요하다. */
export function sampleContentApis(products: ReadonlyMap<string, ProductView>) {
  const body = (blocks: EventInput["body"]) =>
    structuredClone(viewBlocks(blocks, products));
  const events: EventsAPI = {
    async findAll(pageable) {
      const cards = sampleContent().events.map(eventCard);
      return pageOf(
        [
          ...cards.filter((event) => event.phase === "open"),
          ...cards.filter((event) => event.phase === "ended"),
        ],
        pageable,
      );
    },
    async find(slug) {
      const { events, coupons } = sampleContent();
      const event = events.find((item) => item.slug === slug);
      if (!event || phaseOf(event) === "scheduled") return null;
      const card = eventCard(event);
      const coupon = coupons.find((item) => item.id === event.couponId);
      return {
        ...card,
        body: body(event.body),
        coupon: coupon && card.phase === "open" ? offer(coupon) : null,
      };
    },
  };
  const articles: ArticlesAPI = {
    findAll: async (pageable) =>
      pageOf(sampleContent().articles.map(articleCard), pageable),
    async find(slug) {
      const article = sampleContent().articles.find(
        (item) => item.slug === slug,
      );
      return article
        ? { ...articleCard(article), body: body(article.body) }
        : null;
    },
  };
  return { events, articles };
}
export const sampleNotices: NoticesAPI = {
  findAll: async (pageable) =>
    pageOf(sampleContent().notices.map(noticeCard), pageable),
  async find(id) {
    const notice = sampleContent().notices.find((item) => item.id === id);
    return notice ? { ...noticeCard(notice), content: notice.content } : null;
  },
  faqs: async () =>
    sampleContent().faqs.map(({ id, question, answer }) => ({
      id,
      question,
      answer,
    })),
};
/** 견본에는 산 사람이 없으니 리뷰도 없다. 지어내지 않고 빈 상태를 보여 준다. */
const noReviews = async () => {
  throw new Error("견본 상점에서는 리뷰를 쓸 수 없어요.");
};
export const sampleReviews: ReviewsAPI = {
  findAll: async (_productId, _filter, pageable) => pageOf([], pageable),
  summary: async () => ({
    total: 0,
    average: 0,
    averageLabel: "0.0",
    photos: 0,
  }),
  forOrder: async () => [],
  write: noReviews,
  preparePhoto: noReviews,
  completePhoto: noReviews,
};

/** 홈에 더하는 구역, 띠 안내, 메뉴. */
export function sampleHomeContent(): {
  sections: SectionView[];
  announcements: { text: string; href: string }[];
  menus: StorefrontMenus;
} {
  const content = sampleContent();
  const events = content.events
    .map(eventCard)
    .filter((event) => event.phase === "open")
    .slice(0, 3);
  const articles = content.articles.map(articleCard).slice(0, 4);
  return {
    sections: [
      ...(events.length
        ? [{ type: "events" as const, title: "", events }]
        : []),
      ...(articles.length
        ? [{ type: "articles" as const, title: "", articles }]
        : []),
    ],
    announcements: openAnnouncements(content.announcements),
    menus: {
      events: content.events.length > 0,
      articles: articles.length > 0,
      notices: content.notices.length > 0,
      faqs: content.faqs.length > 0,
      coupons: content.coupons.some((coupon) => phaseOf(coupon) === "open"),
    },
  };
}
/** 견본 본문이 가리키는 상품 이름. 테스트에서 빠진 상품이 없는지 본다. */
export const sampleContentProducts = () => {
  const { events, articles, coupons } = sampleContent();
  return [
    ...new Set([
      ...[...events, ...articles].flatMap((item) => blockProductIds(item.body)),
      ...coupons.flatMap((coupon) => coupon.productIds),
    ]),
  ];
};
