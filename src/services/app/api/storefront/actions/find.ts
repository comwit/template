"use server";
import { createAction } from "@/lib/utils";
import {
  articleRepository,
  catalogRepository,
  couponRepository,
  eventRepository,
  faqRepository,
  noticeRepository,
  reviewRepository,
  storefrontRepository,
} from "@/server/repository";
import {
  openAnnouncements,
  storefrontDocument,
  type SectionView,
  type StorefrontSection,
  type StorefrontView,
} from "@/lib/storefront";
import {
  commerceAction,
  presentArticle,
  presentCategory,
  presentEvent,
  presentProduct,
  presentReview,
  publicProducts,
} from "@/server/commerce";
import { config } from "@/server/config";

const everything = { search: "", status: "" };
const one = { page: 1, limit: 1 };

async function sectionProducts(section: StorefrontSection) {
  if (section.source === "manual")
    return publicProducts(section.productIds.slice(0, section.limit));
  if (section.source === "best")
    return publicProducts(await catalogRepository.findBestIds(section.limit));
  const { items } = await catalogRepository.findAll(
    everything,
    { page: 1, limit: section.limit },
    true,
  );
  return items.map(presentProduct);
}
/** 내용이 없는 구역은 null. */
async function presentSection(
  section: StorefrontSection,
  filled: { banners: boolean; categories: boolean },
): Promise<SectionView | null> {
  const { type, title } = section;
  if (type === "banners") return filled.banners ? { type } : null;
  if (type === "categories") return filled.categories ? { type } : null;
  if (type === "products") {
    const products = await sectionProducts(section);
    const { source, image } = section;
    return products.length
      ? { type, title, source, ...(image ? { image } : {}), products }
      : null;
  }
  if (type === "events") {
    const { items } = await eventRepository.findVisible(
      { page: 1, limit: 3 },
      { openOnly: true },
    );
    return items.length
      ? { type, title, events: items.map(presentEvent) }
      : null;
  }
  if (type === "articles") {
    const { items } = await articleRepository.findVisible({
      page: 1,
      limit: 4,
    });
    return items.length
      ? { type, title, articles: items.map(presentArticle) }
      : null;
  }
  const reviews = await reviewRepository.findFeatured(6);
  return reviews.length
    ? { type, title, reviews: reviews.map(presentReview) }
    : null;
}
async function _find(): Promise<StorefrontView> {
  return commerceAction(async () => {
    const content = storefrontDocument(await storefrontRepository.find());
    const banners = content.banners.filter((banner) => banner.enabled);
    const categories = await catalogRepository.findCategories();
    const filled = {
      banners: banners.length > 0,
      categories: categories.length > 0,
    };
    const [sections, events, articles, notices, faqs, coupons] =
      await Promise.all([
        Promise.all(
          content.sections
            .filter((section) => section.enabled)
            .map((section) => presentSection(section, filled)),
        ),
        eventRepository.findVisible(one),
        articleRepository.findVisible(one),
        noticeRepository.findAll(everything, one, true),
        faqRepository.findAll(everything, one, true),
        couponRepository.findOffers(),
      ]);
    return {
      name: config.SHOP_NAME,
      banners,
      sections: sections.filter((section) => section !== null),
      categories: categories.map(presentCategory),
      announcements: openAnnouncements(content.announcements),
      menus: {
        events: events.total > 0,
        articles: articles.total > 0,
        notices: notices.total > 0,
        faqs: faqs.total > 0,
        coupons: coupons.length > 0,
      },
    };
  });
}
export const find = createAction(_find);
