import {
  emptyProductDetail,
  formatMoney,
  formatPriceRange,
  formatOptions,
  formatOrderNumber,
} from "@/lib/commerce";
import { kstCompactDateTime } from "@/lib/kst";
import { sampleData } from "@/lib/sample-shop";
import type {
  ProductView,
  InventoryView,
  OrderView,
  PaymentView,
  DashboardView,
  CustomerView,
  SettingsView,
} from "@/lib/commerce";
import type { ReviewRow } from "@/lib/content";
import { sampleContent } from "@/lib/sample-shop/content-items";
import type { MockContent } from "./mocks/content";
import type { ListQuery } from "@/services/admin/_components/commerce";
export const product: ProductView = {
  id: "0195aa00-1111-7111-8111-111111111111",
  name: "에센셜 코튼 티셔츠",
  slug: "essential-cotton-tee",
  description: "매일 편안하게 입는 코튼 티셔츠",
  categoryId: null,
  status: "active",
  statusLabel: "판매 중",
  images: [],
  detail: emptyProductDetail(),
  createdLabel: kstCompactDateTime(new Date("2026-10-14T09:00:00+09:00")),
  priceLabel: formatPriceRange([29000]),
  skus: [
    {
      id: "0195aa00-2222-7222-8222-222222222222",
      code: "TEE-BLACK-M",
      options: [
        { name: "색상", value: "블랙" },
        { name: "사이즈", value: "M" },
      ],
      optionLabel: formatOptions([
        { name: "색상", value: "블랙" },
        { name: "사이즈", value: "M" },
      ]),
      price: 29000,
      priceLabel: formatMoney(29000),
      onHand: 24,
      reserved: 3,
      available: 21,
      active: true,
    },
  ],
};
export const inventory: InventoryView = {
  ...product.skus[0],
  productId: product.id,
  productName: product.name,
};
export const payment: PaymentView = {
  id: "0195aa00-4444-7444-8444-444444444444",
  orderId: "0195aa00-3333-7333-8333-333333333333",
  displayOrderNumber: formatOrderNumber(
    "order-0195aa00-3333-7333-8333-333333333333",
  ),
  providerOrderId: "order-0195aa00-3333-7333-8333-333333333333",
  status: "done",
  statusLabel: "결제 완료",
  amount: 58000,
  amountLabel: formatMoney(58000),
  refundedAmount: 0,
  refundedLabel: "0원",
  refundableAmount: 58000,
  mode: "test",
  method: "카드",
  receiptUrl: null,
  lastError: null,
  pendingRefundId: null,
  createdLabel: kstCompactDateTime(new Date("2026-10-14T10:00:00+09:00")),
};
export const order: OrderView = {
  id: payment.orderId,
  number: payment.providerOrderId,
  displayNumber: formatOrderNumber(
    "order-0195aa00-3333-7333-8333-333333333333",
  ),
  customerEmail: "customer@example.test",
  status: "confirmed",
  statusLabel: "주문 확인",
  paymentStatus: "paid",
  paymentLabel: "결제 완료",
  fulfillmentStatus: "unfulfilled",
  fulfillmentLabel: "발송 전",
  total: 58000,
  totalLabel: formatMoney(58000),
  createdLabel: kstCompactDateTime(new Date("2026-10-14T10:00:00+09:00")),
  expiresLabel: kstCompactDateTime(new Date("2026-10-14T10:30:00+09:00")),
  subtotalLabel: formatMoney(58000),
  discount: 0,
  discountLabel: "-0원",
  couponName: null,
  shippingFee: 0,
  shippingLabel: "0원",
  address: {
    name: "샘플 고객",
    phone: "010-0000-0000",
    postalCode: "00000",
    address: "스토리북 예시 주소",
    detail: "101호",
    memo: "문 앞에 놓아주세요",
  },
  items: [
    {
      id: "0195aa00-5555-7555-8555-555555555555",
      skuId: inventory.id,
      name: product.name,
      skuCode: inventory.code,
      optionLabel: inventory.optionLabel,
      unitPrice: inventory.price,
      priceLabel: inventory.priceLabel,
      quantity: 2,
      refundedQuantity: 0,
      refundableQuantity: 2,
      discount: 0,
      refundedAmount: 0,
      image: null,
    },
  ],
  payment,
  refunds: [],
  shipment: null,
  history: [
    {
      id: "history-1",
      action: "결제 승인",
      createdLabel: kstCompactDateTime(new Date("2026-10-14T10:00:00+09:00")),
    },
  ],
};
export const dashboard: DashboardView = {
  products: 24,
  orders: 128,
  grossLabel: "5,824,000원",
  netLabel: "5,679,000원",
  refundedLabel: "145,000원",
  lowStock: 3,
  needsReview: 2,
  recent: [order],
};
export const customer: CustomerView = {
  id: "story-customer",
  name: "샘플 고객",
  email: "customer@example.test",
  emailVerified: true,
  createdLabel: kstCompactDateTime(new Date("2026-10-12T14:20:00+09:00")),
};
export const settings: SettingsView = {
  shippingFeeLabel: "3,000원",
  freeShippingThresholdLabel: "50,000원",
  name: "샘플 스토어",
  mode: "test",
  shippingFee: 3000,
  freeShippingThreshold: 50000,
  reservationMinutes: 30,
  paymentReady: false,
  notificationReady: false,
  notificationChannel: "sms",
  databaseReady: true,
  storageReady: true,
  appUrl: "https://shop.example.test",
};
/** 견본 상점을 채운 화면. 관리자 화면을 소개용으로 찍을 때도 쓴다: `parameters: { apiMock: { data: sampleStore } }` */
const content = sampleContent();
const DAY = 24 * 60 * 60 * 1000;
const mug = sampleData.products.find((item) => item.id === "mug")!;
/** 스토리에서만 쓰는 리뷰. 견본 상점과 `seed:catalog` 에는 들어가지 않는다. */
export const reviewExamples: ReviewRow[] = [
  {
    id: "review-1",
    productId: mug.id,
    productName: mug.name,
    author: "예**",
    rating: 5,
    content: "스토리북 예시 리뷰입니다. 사진이 함께 나오는 모습을 봅니다.",
    images: [mug.images[0]],
    attributes: [],
    optionLabel: mug.skus[0].optionLabel,
    dateLabel: "2026. 10. 14.",
    reply: "스토리북 예시 답글입니다.",
    status: "visible",
    statusLabel: "공개",
    featured: true,
  },
  {
    id: "review-2",
    productId: mug.id,
    productName: mug.name,
    author: "시**",
    rating: 4,
    content: "스토리북 예시 리뷰입니다. 사진이 없는 리뷰입니다.",
    images: [],
    attributes: [],
    optionLabel: mug.skus[1].optionLabel,
    dateLabel: "2026. 10. 12.",
    reply: null,
    status: "visible",
    statusLabel: "공개",
    featured: false,
  },
];

/**
 * 견본 상품, 진열, 콘텐츠를 관리자가 모두 등록한 상태로 옮긴 apiMock 데이터.
 * 견본에 없는 끝난 이벤트, 비율 쿠폰, 매거진 글, 띠 안내는 화면을 보려고 스토리에만 더했다.
 */
export const sampleStore = {
  products: sampleData.products.map((item) => ({
    ...item,
    createdLabel: product.createdLabel,
  })),
  categories: sampleData.categories,
  storefront: {
    banners: sampleData.home.banners,
    announcements: [
      {
        text: "스토리북 예시 안내입니다",
        href: "/notices",
        startsAt: null,
        endsAt: null,
        enabled: true,
      },
      {
        text: "두 번째 예시 안내입니다",
        href: "",
        startsAt: null,
        endsAt: null,
        enabled: true,
      },
    ],
    collections: sampleData.home.sections.flatMap((section) =>
      section.type === "products" && section.source === "manual"
        ? [
            {
              title: section.title,
              ...(section.image ? { image: section.image } : {}),
              productIds: section.products.map((item) => item.id),
            },
          ]
        : [],
    ),
  },
  cart: {},
  content: {
    ...content,
    coupons: [
      ...content.coupons,
      {
        ...content.coupons[0],
        id: "LIVING10",
        code: "LIVING10",
        name: "예시 10% 쿠폰",
        type: "percent",
        value: 10,
        minAmount: 0,
        maxDiscount: 5000,
      },
    ],
    events: [
      ...content.events.map((event) => ({ ...event, id: event.slug })),
      {
        ...content.events[0],
        id: "desk-week",
        slug: "desk-week",
        title: "예시로 넣은 끝난 이벤트",
        summary: "기간이 끝난 이벤트가 어떻게 보이는지 봅니다.",
        couponId: null,
        startsAt: Date.now() - 30 * DAY,
        endsAt: Date.now() - 10 * DAY,
      },
    ],
    articles: [
      {
        id: "choose-a-mug",
        slug: "choose-a-mug",
        title: "예시로 넣은 매거진 글",
        summary: "글과 사진, 상품이 섞인 본문을 봅니다.",
        image: sampleData.home.banners[1].image,
        body: [
          {
            type: "text",
            markdown:
              "## 스토리북 예시 글\n\n본문은 관리자의 매거진에서 씁니다.",
          },
          { type: "products", title: "글 속 상품", productIds: [mug.id] },
        ],
        status: "published",
        publishedAt: Date.now() - 3 * DAY,
      },
    ],
    claims: [],
    reviews: [],
  } satisfies MockContent,
};
export function listQuery<T>(
  items: T[],
  state: "ready" | "loading" | "error" = "ready",
): ListQuery<T> {
  return {
    data: {
      items,
      total: items.length,
      page: 1,
      limit: 10,
      totalPages: items.length ? 1 : 0,
    },
    isLoading: state === "loading",
    isFetching: false,
    isSuccess: state === "ready",
    isError: state === "error",
    error: state === "error" ? "데이터를 불러오지 못했습니다." : null,
  };
}
