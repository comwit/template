import { z } from "zod";
import { formatMoney } from "./format";

/** 할인 금액을 정하는 조건. `productIds` 가 비어 있으면 모든 상품에 쓴다. */
export type CouponTerms = {
  type: "percent" | "fixed";
  value: number;
  minAmount: number;
  maxDiscount: number | null;
  productIds: string[];
};
export type DiscountLine = {
  productId: string;
  unitPrice: number;
  quantity: number;
};
export type CouponQuote = {
  discount: number;
  /** 줄마다 나눠 준 할인. 합이 `discount` 와 같다. */
  lines: number[];
  /** 쓸 수 없는 이유. 쓸 수 있으면 null. */
  reason: string | null;
};

const amountOf = (line: DiscountLine) => line.unitPrice * line.quantity;

/**
 * 주문서와 주문 생성이 함께 쓰는 할인 계산. 최소 금액과 할인 대상은 쿠폰 대상 상품의 할인 전 합계이고
 * 배송비는 깎지 않는다. 비율은 원 단위로 내리고, 남는 원은 마지막 대상 줄에 준다.
 */
export function quoteCoupon(
  terms: CouponTerms,
  lines: DiscountLine[],
  shippingFee = 0,
): CouponQuote {
  const none = lines.map(() => 0);
  const refuse = (reason: string) => ({ discount: 0, lines: none, reason });
  const targets = lines.flatMap((line, index) =>
    !terms.productIds.length || terms.productIds.includes(line.productId)
      ? [index]
      : [],
  );
  const base = targets.reduce((sum, index) => sum + amountOf(lines[index]), 0);
  if (!base) return refuse("담은 상품에는 쓸 수 없어요.");
  if (base < terms.minAmount)
    return refuse(
      `${formatMoney(terms.minAmount - base)} 더 담으면 쓸 수 있어요.`,
    );
  const raw =
    terms.type === "percent"
      ? Math.floor((base * terms.value) / 100)
      : terms.value;
  const discount = Math.min(raw, terms.maxDiscount ?? raw, base);
  if (discount <= 0) return refuse("할인할 금액이 없어요.");
  const subtotal = lines.reduce((sum, line) => sum + amountOf(line), 0);
  if (subtotal - discount + shippingFee <= 0)
    return refuse("결제할 금액이 남지 않아 쓸 수 없어요.");

  const shares = [...none];
  let left = discount;
  for (const index of targets.slice(0, -1)) {
    shares[index] = Math.floor((discount * amountOf(lines[index])) / base);
    left -= shares[index];
  }
  // 남는 원은 마지막 줄부터 준다. 그 줄 금액을 넘으면 앞줄로 넘긴다.
  for (const index of targets.toReversed()) {
    const added = Math.min(left, amountOf(lines[index]) - shares[index]);
    shares[index] += added;
    left -= added;
  }
  return { discount, lines: shares, reason: null };
}

/** 한 줄에서 `quantity` 개를 돌려줄 때의 금액. 수량 비율로 내리고 마지막 수량이 나머지를 받는다. */
export function refundAmount(
  line: {
    unitPrice: number;
    quantity: number;
    discount: number;
    refundedQuantity: number;
    /** 이 줄에서 이미 돌려준 금액. */
    refundedAmount: number;
  },
  quantity: number,
): number {
  const paid = line.unitPrice * line.quantity - line.discount;
  return line.refundedQuantity + quantity >= line.quantity
    ? paid - line.refundedAmount
    : Math.floor((paid * quantity) / line.quantity);
}

const time = z.number().int().positive().nullable().default(null);
export const couponCode = z
  .string()
  .trim()
  .toUpperCase()
  .min(3, "쿠폰 코드를 3자 이상 적어주세요.")
  .max(40)
  .regex(/^[A-Z0-9-]+$/, "쿠폰 코드는 영문, 숫자, 하이픈만 쓸 수 있습니다.");
export const couponSchema = z
  .object({
    id: z.string().uuid().optional(),
    code: couponCode,
    name: z.string().trim().min(1, "쿠폰 이름을 적어주세요.").max(60),
    type: z.enum(["percent", "fixed"]),
    value: z.number().int().min(1, "할인을 적어주세요.").max(100_000_000),
    minAmount: z.number().int().min(0).max(1_000_000_000).default(0),
    maxDiscount: z
      .number()
      .int()
      .min(1)
      .max(100_000_000)
      .nullable()
      .default(null),
    productIds: z.array(z.string().uuid()).max(500).default([]),
    startsAt: time,
    endsAt: time,
    issueLimit: z
      .number()
      .int()
      .min(1)
      .max(10_000_000)
      .nullable()
      .default(null),
    perCustomerLimit: z.number().int().min(1).max(100).default(1),
    active: z.boolean().default(true),
  })
  .refine((coupon) => coupon.type === "fixed" || coupon.value <= 100, {
    path: ["value"],
    message: "비율은 100%까지 적을 수 있습니다.",
  })
  .refine(
    ({ startsAt, endsAt }) =>
      startsAt === null || endsAt === null || startsAt < endsAt,
    { path: ["endsAt"], message: "끝나는 시각을 시작보다 뒤로 정해주세요." },
  );
export type CouponInput = z.infer<typeof couponSchema>;
export const freshCoupon = (): CouponInput => ({
  code: "",
  name: "",
  type: "fixed",
  value: 0,
  minAmount: 0,
  maxDiscount: null,
  productIds: [],
  startsAt: null,
  endsAt: null,
  issueLimit: null,
  perCustomerLimit: 1,
  active: true,
});

export const benefitLabel = ({ type, value }: CouponTerms) =>
  type === "percent" ? `${value}%` : formatMoney(value);
/** 예: 대상 상품 60,000원 이상, 최대 15,000원 할인 */
export const conditionLabel = (terms: CouponTerms) =>
  [
    terms.minAmount
      ? `${terms.productIds.length ? "대상 상품 " : ""}${formatMoney(terms.minAmount)} 이상`
      : terms.productIds.length
        ? "대상 상품"
        : "모든 상품",
    terms.type === "percent" && terms.maxDiscount
      ? `최대 ${formatMoney(terms.maxDiscount)} 할인`
      : "",
  ]
    .filter(Boolean)
    .join(", ");

/** 받기 전의 쿠폰. */
export type CouponView = {
  id: string;
  name: string;
  benefitLabel: string;
  conditionLabel: string;
  periodLabel: string;
  /** 로그인한 손님이 지금 받을 수 있는지. 못 받으면 `stateLabel` 이 이유다. */
  claimable: boolean;
  stateLabel: string;
};
/** 받은 쿠폰 한 장. */
export type CouponClaimView = {
  id: string;
  name: string;
  benefitLabel: string;
  conditionLabel: string;
  periodLabel: string;
  usable: boolean;
  stateLabel: string;
};
/** 주문서에서 고르는 쿠폰. 할인은 서버가 지금 장바구니로 계산한다. */
export type CouponChoice = {
  id: string;
  name: string;
  discount: number;
  discountLabel: string;
  reason: string | null;
};
export type CouponRow = {
  id: string;
  code: string;
  name: string;
  benefitLabel: string;
  conditionLabel: string;
  periodLabel: string;
  issuedLabel: string;
  status: "scheduled" | "open" | "ended" | "stopped";
  statusLabel: string;
};
