import { articles as liveArticles } from "@/services/app/api/articles";
import { coupons as liveCoupons } from "@/services/app/api/coupons";
import { events as liveEvents } from "@/services/app/api/events";
import { notices as liveNotices } from "@/services/app/api/notices";
import { reviews as liveReviews } from "@/services/app/api/reviews";
import { catalog as liveCatalog } from "@/services/app/api/catalog";
import { storefront as liveStorefront } from "@/services/app/api/storefront";
import { cart as liveCart } from "@/services/app/api/cart";
import { customerOrders as liveOrders } from "@/services/app/api/orders";
import { user as liveUser } from "@/services/app/api/user";
import {
  sampleArticles,
  sampleCart,
  sampleCatalog,
  sampleCoupons,
  sampleEvents,
  sampleNotices,
  sampleOrders,
  sampleReviews,
  sampleStorefront,
  sampleUser,
} from "@/lib/sample-shop";
import { sampleShop } from "@/lib/shop-mode";

/**
 * 견본과 실제가 갈리는 유일한 자리. 화면과 model 은 여기서 API 를 가져온다.
 * `api/{domain}/index.ts` 는 빌드가 통째로 바꿔 쓰므로 그 안에 조건을 넣지 않는다.
 */
export const catalog = sampleShop ? sampleCatalog : liveCatalog;
export const storefront = sampleShop ? sampleStorefront : liveStorefront;
export const cart = sampleShop ? sampleCart : liveCart;
export const customerOrders = sampleShop ? sampleOrders : liveOrders;
export const user = sampleShop ? sampleUser : liveUser;
export const articles = sampleShop ? sampleArticles : liveArticles;
export const coupons = sampleShop ? sampleCoupons : liveCoupons;
export const events = sampleShop ? sampleEvents : liveEvents;
export const notices = sampleShop ? sampleNotices : liveNotices;
export const reviews = sampleShop ? sampleReviews : liveReviews;
