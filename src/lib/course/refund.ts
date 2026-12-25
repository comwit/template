import { kstDay } from "./format";
import type { RefundQuoteView } from "./types";

/**
 * 환불 금액 계산. 서버, 화면, 스토리북이 모두 이 파일만 쓴다. DB와 시계를 읽지 않는다.
 *
 * 기준은 평생교육법 시행령 별표 3 비고 4(녹화한 원격교육)다. 낸 돈에서 실제로 들은 레슨의 값만 뺀다.
 * 위약금은 받지 않는다. 가게는 이보다 넉넉하게만 바꿀 수 있다(`refundPolicy` 가 하한을 지킨다).
 */

/** 전자상거래법 제17조의 청약철회 기간. 이보다 짧게 정할 수 없다. */
export const MIN_REFUND_WINDOW_DAYS = 7;

export type RefundPolicy = {
  /** 결제한 다음 날부터 세는 날 수. 이 기간에는 수강 기간이 끝났어도 들은 만큼만 뺀다. */
  windowDays: number;
  /** 위 기간 안에서 들은 비율이 이 값(%)보다 적으면 전액을 돌려준다. 0이면 쓰지 않는다. */
  fullProgress: number;
};
export function refundPolicy(input: Partial<RefundPolicy> = {}): RefundPolicy {
  return {
    windowDays: Math.max(
      MIN_REFUND_WINDOW_DAYS,
      Math.trunc(input.windowDays ?? MIN_REFUND_WINDOW_DAYS),
    ),
    fullProgress: Math.min(100, Math.max(0, input.fullProgress ?? 0)),
  };
}

/** 값을 따로 셈하는 한 덩어리. 강의 하나, 또는 파일 상품의 파일 묶음. */
export type RefundPart = {
  title: string;
  unit: "레슨" | "파일";
  total: number;
  /** 연 레슨이나 내려받은 파일 수. */
  used: number;
  /** 묶음에서 낸 돈을 나누는 비율(정가). 모두 0이면 레슨 수로 나눈다. */
  weight: number;
  /** 이 강의를 볼 수 있는 마지막 때. 기한이 없으면 null. */
  endsAt: Date | null;
};
export type RefundInputs = {
  /** 쿠폰과 할인을 뺀, 실제로 낸 돈. */
  paid: number;
  /** 이미 돌려준 돈. */
  refunded: number;
  paidAt: Date;
  /** 환불을 신청한 때. 처리가 늦어져도 손님에게 불리해지지 않도록 기간은 이때로 본다. */
  requestedAt: Date;
  parts: RefundPart[];
  policy: RefundPolicy;
};
export type RefundLine = {
  title: string;
  unit: RefundPart["unit"];
  total: number;
  used: number;
  /** 이 덩어리에 해당하는 낸 돈. */
  share: number;
  /** 들은 만큼 뺀 돈. */
  deduction: number;
  ended: boolean;
};
export type RefundReason =
  /** 들은 것이 없다 */
  | "unused"
  /** 가게가 정한 전액 환불 범위 안이다 */
  | "full"
  /** 들은 만큼 뺐다 */
  | "used"
  /** 모두 들었거나 기간이 끝나 남은 것이 없다 */
  | "none"
  /** 돌려줄 돈을 이미 다 돌려줬다 */
  | "settled";
export type RefundQuote = {
  /** 지금 돌려줄 돈. */
  amount: number;
  /** 결제에 남아 있는 돈. 관리자가 늘릴 수 있는 한도다. */
  max: number;
  paid: number;
  refunded: number;
  deduction: number;
  reason: RefundReason;
  lines: RefundLine[];
  policy: RefundPolicy;
};

/** 결제한 날은 세지 않는다(민법의 초일 불산입). 한국 날짜로 며칠째인지 돌려준다. */
export const daysSincePayment = (paidAt: Date, now: Date) =>
  Math.round((Date.parse(kstDay(now)) - Date.parse(kstDay(paidAt))) / 86_400_000);

/** 금액을 비율대로 나눈다. 남는 원은 나머지가 큰 쪽에 1원씩 주어 합이 항상 `amount` 와 같다. */
export function splitWon(amount: number, weights: number[]): number[] {
  const sum = weights.reduce((total, weight) => total + weight, 0);
  if (!sum) return weights.map((_, index) => (index ? 0 : amount));
  const exact = weights.map((weight) => (amount * weight) / sum);
  const shares = exact.map(Math.floor);
  const rest = amount - shares.reduce((total, share) => total + share, 0);
  exact
    .map((value, index) => ({ index, left: value - Math.floor(value) }))
    .sort((a, b) => b.left - a.left || a.index - b.index)
    .slice(0, rest)
    .forEach(({ index }) => shares[index]++);
  return shares;
}

export function calculateRefund(input: RefundInputs): RefundQuote {
  const { paid, refunded, policy } = input;
  const within =
    daysSincePayment(input.paidAt, input.requestedAt) <= policy.windowDays;
  const parts = input.parts.map((part) => ({
    ...part,
    used: Math.min(Math.max(0, part.used), part.total),
    ended: !within && part.endsAt !== null && part.endsAt <= input.requestedAt,
  }));
  const priced = parts.some((part) => part.weight > 0);
  const shares = splitWon(
    paid,
    parts.map((part) => (priced ? part.weight : part.total)),
  );
  const lines: RefundLine[] = parts.map(({ title, unit, total, used, ended }, index) => ({
    title,
    unit,
    total,
    used,
    ended,
    share: shares[index],
    // 1원 아래는 버린다. 손님에게 덜 빼는 쪽이다.
    deduction: ended
      ? shares[index]
      : total
        ? Math.floor((shares[index] * used) / total)
        : 0,
  }));
  const total = lines.reduce((sum, line) => sum + line.total, 0);
  const used = lines.reduce((sum, line) => sum + line.used, 0);
  const untouched = lines.every((line) => !line.used && !line.ended);
  const full =
    within && total > 0 && (used / total) * 100 < policy.fullProgress;
  const deduction =
    untouched || full ? 0 : lines.reduce((sum, line) => sum + line.deduction, 0);
  const max = Math.max(0, paid - refunded);
  const amount = Math.max(0, max - deduction);
  return {
    amount,
    max,
    paid,
    refunded,
    deduction,
    reason: amount
      ? untouched
        ? "unused"
        : full
          ? "full"
          : "used"
      : deduction >= paid
        ? "none"
        : "settled",
    lines,
    policy,
  };
}

/** 관리자가 돌려줄 금액을 정한다. 계산한 금액보다 적게는 못 하고, 늘리면 이유가 있어야 한다. 안 되면 이유를 글로 돌려준다. */
export function checkRefundAmount(
  quote: Pick<RefundQuote, "amount" | "max">,
  amount: number,
  note: string,
): string | null {
  if (amount < 1) return "돌려줄 금액이 0원입니다. 금액을 늘리려면 이유와 함께 적어주세요.";
  if (amount > quote.max)
    return `결제에 남은 ${formatWon(quote.max)}까지만 환불할 수 있습니다.`;
  if (amount < quote.amount)
    return `계산한 금액 ${formatWon(quote.amount)}보다 적게 환불할 수 없습니다.`;
  if (amount > quote.amount && note.trim().length < 2)
    return `계산한 금액은 ${formatWon(quote.amount)}입니다. 더 돌려주는 이유를 적어주세요.`;
  return null;
}

// ── 화면에 보이는 글 ─────────────────────────────────────────────
/** `formatMoney` 는 0을 「무료」로 쓴다. 환불에서는 0원이라고 적는다. */
export const formatWon = (amount: number) =>
  `${amount.toLocaleString("ko-KR")}원`;

const minusWon = (amount: number) =>
  amount ? `−${formatWon(amount)}` : formatWon(0);

export function refundSummary(quote: RefundQuote): string {
  const files =
    quote.lines.length > 0 && quote.lines.every((line) => line.unit === "파일");
  switch (quote.reason) {
    case "unused":
      return `${files ? "내려받은 파일이" : "들은 레슨이"} 없어 ${quote.refunded ? "남은" : "낸"} 금액을 모두 돌려드려요.`;
    case "full":
      return `결제하고 ${quote.policy.windowDays}일 안이고 들은 비율이 ${quote.policy.fullProgress}%보다 적어 모두 돌려드려요.`;
    case "used":
      return `낸 금액에서 ${files ? "내려받은 파일" : "들은 레슨"}만큼만 빼고 돌려드려요.`;
    case "none":
      if (quote.lines.some((line) => line.ended))
        return "볼 수 있는 기간이 끝나 계산한 환불 금액이 없어요.";
      return `${files ? "파일을 모두 내려받아" : "레슨을 모두 들어"} 계산한 환불 금액이 없어요.`;
    case "settled":
      return "이미 돌려드린 금액을 빼면 남은 환불 금액이 없어요.";
  }
}
/** 한 줄 계산식. 예: `48,000원 ÷ 12레슨 × 3레슨` */
export const refundFormula = (line: RefundLine) =>
  line.ended
    ? "볼 수 있는 기간이 끝났어요"
    : line.used
      ? `${formatWon(line.share)} ÷ ${line.total}${line.unit} × ${line.used}${line.unit}`
      : `아직 ${line.unit === "파일" ? "내려받지" : "듣지"} 않았어요`;

/** 이용 안내와 결제 화면에 보이는 환불 기준. 설정을 바꾸면 글도 따라 바뀐다. */
export function refundPolicyLines(policy: RefundPolicy): string[] {
  return [
    "아직 들은 레슨이 없으면 낸 금액을 모두 돌려드려요.",
    ...(policy.fullProgress
      ? [
          `결제하고 ${policy.windowDays}일 안에 들은 레슨이 ${policy.fullProgress}%보다 적어도 모두 돌려드려요.`,
        ]
      : []),
    "들은 레슨이 있으면 그만큼만 빼고 돌려드려요. 낸 금액 ÷ 전체 레슨 × 들은 레슨으로 셈하고, 조금이라도 재생했거나 끝냈다고 누른 레슨을 들은 것으로 봐요.",
    "묶음은 강의마다 정가 비율로 나눠서 같은 방법으로 셈해요. 파일 상품은 내려받은 파일만큼 빼요.",
    "쿠폰을 썼다면 실제로 낸 금액으로 셈해요. 쓴 쿠폰은 다시 생기지 않아요.",
    "환불이 끝나면 그 강의와 파일은 더 볼 수 없어요. 이미 받은 수료증은 남아요.",
    "내용이 안내와 다르거나 영상이 나오지 않았다면 신청할 때 적어 주세요. 확인한 뒤 들은 레슨과 관계없이 돌려드려요.",
  ];
}

/** 화면에 그대로 그릴 수 있는 모양. 손님과 관리자가 같은 계산을 본다. */
export function refundView(quote: RefundQuote): RefundQuoteView {
  return {
    amount: quote.amount,
    amountLabel: formatWon(quote.amount),
    max: quote.max,
    maxLabel: formatWon(quote.max),
    paidLabel: formatWon(quote.paid),
    refunded: quote.refunded,
    refundedLabel: formatWon(quote.refunded),
    summary: refundSummary(quote),
    lines: quote.lines.map((line) => ({
      title: line.title,
      formula: refundFormula(line),
      deductionLabel: minusWon(line.deduction),
    })),
    policy: refundPolicyLines(quote.policy),
  };
}
