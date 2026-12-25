import { freshCoupon } from "@/lib/commerce";
import type { ImageAsset } from "@/lib/image";
import type { SampleContent } from "./content";
import { pictureSizes } from "./items";

/**
 * 견본 이벤트, 쿠폰, 공지, 자주 묻는 것. 연결하기 전에는 이 파일을 고치면 화면이 바뀌고,
 * `pnpm seed:catalog` 가 DB 로 옮긴다. 옮긴 뒤에는 관리자의 콘텐츠 메뉴에서 고친다.
 * 배송과 교환 규칙은 예시이니 실제 규칙으로 바꾼다. 상품은 items.ts 의 id 로 적는다.
 * 띠 안내(`announcements`)와 매거진(`articles`)은 비워 두었다. 채우면 메뉴와 홈 구역이 저절로 나온다.
 * 기간을 적을 때는 `kstMidnight(now, 며칠)` 처럼 오늘에서 며칠로 적어, 언제 열어도 진행 중으로 보이게 한다.
 */
const picture = (file: string): ImageAsset => {
  const [width, height] = pictureSizes[file] ?? [1000, 1000];
  return { url: `/sample/${file}`, width, height };
};

// 기간을 적을 때 쓰도록 지금 시각을 받는다.
export function sampleContent(_now = Date.now()): SampleContent {
  return {
    announcements: [],
    coupons: [
      {
        ...freshCoupon(),
        id: "HELLO3000",
        code: "HELLO3000",
        name: "반가워요 쿠폰",
        value: 3000,
        minAmount: 30000,
      },
    ],
    events: [
      {
        slug: "hello",
        title: "처음 오셨다면 3,000원 쿠폰",
        summary: "30,000원 이상 주문할 때 쓸 수 있어요.",
        image: picture("banner-1.svg"),
        mobileImage: null,
        couponId: "HELLO3000",
        startsAt: null,
        endsAt: null,
        status: "published",
        body: [
          {
            type: "text",
            markdown:
              "## 쿠폰 받고 시작해요\n\n아래에서 쿠폰을 받으면 주문서에서 바로 고를 수 있어요. 한 사람이 한 장 받을 수 있어요.",
          },
          {
            type: "products",
            title: "처음이라면 이것부터",
            productIds: ["mug", "notebook", "tote", "blanket"],
          },
        ],
      },
    ],
    articles: [],
    notices: [
      {
        id: "delivery",
        title: "배송과 교환 안내",
        content:
          "평일 오후 2시까지 결제한 주문은 그날 보내요. 보낸 뒤 1–2일 안에 도착해요.\n\n받은 날부터 7일 안에 교환과 반품을 신청할 수 있어요. 쓰지 않은 상품이어야 해요.",
        pinned: true,
        status: "published",
        publishedAt: null,
      },
    ],
    faqs: [
      {
        id: "delivery-time",
        question: "배송은 얼마나 걸리나요?",
        answer:
          "평일 오후 2시까지 결제하면 그날 보내고, 보낸 뒤 1–2일 안에 도착해요.",
        position: 0,
        status: "published",
      },
      {
        id: "exchange",
        question: "교환이나 반품은 어떻게 하나요?",
        answer:
          "받은 날부터 7일 안에 가게로 연락해 주세요. 쓰지 않은 상품이어야 해요.",
        position: 1,
        status: "published",
      },
      {
        id: "cancel",
        question: "주문을 취소하고 싶어요.",
        answer:
          "결제하기 전의 주문은 주문 상세에서 바로 취소할 수 있어요. 결제한 주문은 보내기 전에 가게로 연락해 주세요.",
        position: 2,
        status: "published",
      },
    ],
  };
}
