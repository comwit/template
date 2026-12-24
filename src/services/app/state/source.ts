import { catalog as liveCatalog } from "@/services/app/api/catalog";
import { checkout as liveCheckout } from "@/services/app/api/checkout";
import { community as liveCommunity } from "@/services/app/api/community";
import { content as liveContent } from "@/services/app/api/content";
import { enrollments as liveEnrollments } from "@/services/app/api/enrollments";
import { orders as liveOrders } from "@/services/app/api/orders";
import { purchases as livePurchases } from "@/services/app/api/purchases";
import { user as liveUser } from "@/services/app/api/user";
import {
  sampleCatalog,
  sampleCheckout,
  sampleCommunity,
  sampleContent,
  sampleEnrollments,
  sampleOrders,
  samplePurchases,
  sampleUser,
} from "@/lib/sample-course";
import { sampleCourse } from "@/lib/course-mode";

/**
 * 견본과 실제가 갈리는 유일한 자리. 화면과 model 은 여기서 API 를 가져온다.
 * `api/{domain}/index.ts` 는 빌드가 통째로 바꿔 쓰므로 그 안에 조건을 넣지 않는다.
 */
export const catalog = sampleCourse ? sampleCatalog : liveCatalog;
export const checkout = sampleCourse ? sampleCheckout : liveCheckout;
export const community = sampleCourse ? sampleCommunity : liveCommunity;
export const content = sampleCourse ? sampleContent : liveContent;
export const enrollments = sampleCourse ? sampleEnrollments : liveEnrollments;
export const orders = sampleCourse ? sampleOrders : liveOrders;
export const purchases = sampleCourse ? samplePurchases : livePurchases;
export const user = sampleCourse ? sampleUser : liveUser;
