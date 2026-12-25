import { z } from "zod";
import { kstShortDate } from "@/lib/kst";

/** UTC ms. 관리자 화면은 한국 시간으로 보여 주고 이 값으로 바꿔 보낸다. */
export const timeSchema = z.number().int().positive().nullable().default(null);

export type Period = { startsAt: number | null; endsAt: number | null };
export type Phase = "scheduled" | "open" | "ended";

/** 시작 시각이 되면 열리고 끝 시각이 되면 닫힌다. 비운 쪽은 제한이 없다. */
export function phaseOf(period: Period, now = Date.now()): Phase {
  if (period.endsAt !== null && period.endsAt <= now) return "ended";
  if (period.startsAt !== null && period.startsAt > now) return "scheduled";
  return "open";
}
export const phaseLabels: Record<Phase, string> = {
  scheduled: "예정",
  open: "진행 중",
  ended: "종료",
};

export const validPeriod = ({ startsAt, endsAt }: Period) =>
  startsAt === null || endsAt === null || startsAt < endsAt;
export const periodMessage = "끝나는 시각을 시작보다 뒤로 정해주세요.";

/** 끝 시각이 자정이면 그 전날까지로 적는다. */
export function periodLabel(
  { startsAt, endsAt }: Period,
  now = Date.now(),
): string {
  const start = startsAt === null ? "" : kstShortDate(startsAt, now);
  const end = endsAt === null ? "" : kstShortDate(endsAt - 1, now);
  if (!start && !end) return "상시";
  return start && end
    ? `${start} – ${end}`
    : end
      ? `${end}까지`
      : `${start}부터`;
}

/** 화면 주소의 마지막 부분. 관리자가 비워 두지 않게 새 글마다 하나 만들어 준다. */
export const slugSchema = z
  .string()
  .trim()
  .max(120)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "주소는 영문 소문자, 숫자, 하이픈만 쓸 수 있습니다.",
  );
export const newSlug = (prefix: string) =>
  `${prefix}-${Math.random().toString(36).slice(2, 8).padEnd(6, "0")}`;
