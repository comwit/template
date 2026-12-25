import { z } from "zod";
import type { ImageAsset } from "@/lib/image";
import {
  imageSchema,
  entityId,
  type ProductView,
  type CategoryView,
} from "@/lib/commerce";
import {
  periodMessage,
  phaseOf,
  timeSchema,
  validPeriod,
  type ArticleCard,
  type EventCard,
  type ReviewView,
} from "@/lib/content";
// Keep links inside this shop; reject protocol-relative and script URLs.
export const storefrontHref = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => /^\/(?!\/)/.test(value) && !/[\\\u0000-\u0020]/.test(value),
    "쇼핑몰 내부 주소를 입력해주세요.",
  );
/** 맨 위 한 줄 안내. 기간을 정하면 저절로 나오고 사라진다. */
const announcementSchema = z
  .object({
    text: z.string().trim().min(1, "안내 문구를 적어주세요.").max(80),
    href: storefrontHref.or(z.literal("")).default(""),
    startsAt: timeSchema,
    endsAt: timeSchema,
    enabled: z.boolean().default(true),
  })
  .refine(validPeriod, { path: ["endsAt"], message: periodMessage });

export const sectionTypes = [
  "banners",
  "categories",
  "products",
  "events",
  "articles",
  "reviews",
] as const;
export type SectionType = (typeof sectionTypes)[number];
/** 홈의 한 구역. `source` 부터는 상품 구역에서만 쓴다. */
const sectionSchema = z.object({
  type: z.enum(sectionTypes),
  enabled: z.boolean().default(true),
  title: z.string().trim().max(80).default(""),
  /** new 는 최근 등록순, best 는 최근 30일에 많이 팔린 순서다. */
  source: z.enum(["new", "best", "manual"]).default("manual"),
  productIds: z.array(entityId).max(24).default([]),
  /** 상품과 함께 놓는 큰 사진. 비우면 상품만 나온다. */
  image: imageSchema.optional(),
  limit: z.number().int().min(1).max(24).default(8),
});
export type StorefrontSection = z.infer<typeof sectionSchema>;

export const storefrontSchema = z.object({
  banners: z
    .array(
      z.object({
        image: imageSchema,
        alt: z.string().trim().min(1).max(160),
        href: storefrontHref,
        enabled: z.boolean(),
        /** 사진 위에 얹는 문구. 제목을 비우면 사진만 나온다(글자가 들어간 사진). */
        title: z.string().trim().max(60).optional(),
        text: z.string().trim().max(120).optional(),
        /** 사진 배경색. 문구 자리의 바탕을 여기에 맞춘다. */
        color: z
          .string()
          .regex(/^#[0-9a-f]{6}$/i)
          .optional(),
      }),
    )
    .max(12)
    .default([]),
  announcements: z.array(announcementSchema).max(5).default([]),
  /** 홈 구역의 순서. 옛 문서에는 없어서 `sectionsOf` 가 만들어 준다. */
  sections: z
    .array(sectionSchema)
    .max(20)
    .refine(
      (sections) =>
        sectionTypes.every(
          (type) =>
            type === "products" ||
            sections.filter((section) => section.type === type).length < 2,
        ),
      "같은 구역을 두 번 넣을 수 없습니다.",
    )
    .optional(),
  /** `sections` 가 생기기 전의 상품 진열. 읽기만 하고 새로 저장하지 않는다. */
  collections: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(80),
        productIds: z.array(entityId).max(24),
        /** 상품과 함께 놓는 큰 사진. 비우면 상품만 나온다. */
        image: imageSchema.optional(),
      }),
    )
    .max(24)
    .default([]),
});
export type StorefrontInput = z.infer<typeof storefrontSchema>;
/** 관리자가 고치는 문서. 구역이 늘 채워져 있다. */
export type StorefrontDocument = Omit<
  StorefrontInput,
  "collections" | "sections"
> & { sections: StorefrontSection[] };

export type SectionView =
  | { type: "banners" }
  | { type: "categories" }
  | {
      type: "products";
      title: string;
      source: StorefrontSection["source"];
      image?: ImageAsset;
      products: ProductView[];
    }
  | { type: "events"; title: string; events: EventCard[] }
  | { type: "articles"; title: string; articles: ArticleCard[] }
  | { type: "reviews"; title: string; reviews: ReviewView[] };

/** 손님에게 보여 줄 내용이 있는 화면. 없으면 메뉴를 그리지 않는다. */
export type StorefrontMenus = {
  events: boolean;
  articles: boolean;
  notices: boolean;
  faqs: boolean;
  coupons: boolean;
};
export type StorefrontView = {
  name: string;
  banners: StorefrontInput["banners"];
  /** 켜져 있고 내용이 있는 구역만 순서대로 담는다. */
  sections: SectionView[];
  categories: CategoryView[];
  announcements: { text: string; href: string }[];
  menus: StorefrontMenus;
};
export const emptyStorefront = (): StorefrontInput => ({
  banners: [],
  announcements: [],
  collections: [],
});

export const homeSection = (
  type: SectionType,
  change: Partial<StorefrontSection> = {},
): StorefrontSection => ({
  type,
  enabled: true,
  title: "",
  source: "manual",
  productIds: [],
  limit: 8,
  ...change,
});
/** 구역을 정하기 전의 홈: 배너, 카테고리, 진열, 새 상품, 그 아래 이벤트와 매거진과 리뷰. */
export function sectionsOf(
  content: Pick<StorefrontInput, "sections" | "collections">,
): StorefrontSection[] {
  if (content.sections) return content.sections;
  return [
    homeSection("banners"),
    homeSection("categories"),
    ...content.collections.map(({ title, productIds, image }) =>
      homeSection("products", { title, productIds, image, limit: 24 }),
    ),
    homeSection("products", { source: "new", title: "새 상품" }),
    homeSection("events"),
    homeSection("articles"),
    homeSection("reviews"),
  ];
}
export function storefrontDocument(raw: string | null): StorefrontDocument {
  const { collections, sections, ...content } = raw
    ? storefrontSchema.parse(JSON.parse(raw))
    : emptyStorefront();
  return { ...content, sections: sectionsOf({ collections, sections }) };
}
/** 지금 보여 줄 띠 안내. */
export const openAnnouncements = (
  announcements: StorefrontInput["announcements"],
  now = Date.now(),
) =>
  announcements
    .filter((item) => item.enabled && phaseOf(item, now) === "open")
    .map(({ text, href }) => ({ text, href }));

/** 홈의 상품 구역에 담긴 상품. 상세가 목록 없이 열릴 때 먼저 찾아본다. */
export const homeProducts = (home: StorefrontView | null | undefined) =>
  (home?.sections ?? []).flatMap((section) =>
    section.type === "products" ? section.products : [],
  );
