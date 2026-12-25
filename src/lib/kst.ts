/** Format a KST date, e.g. '2026. 07. 20.'. */
export function kstDate(date: Date): string {
  return date.toLocaleDateString('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

/** Format KST date/time in 24-hour notation, e.g. '2026. 07. 20. 15:04:05'. */
export function kstDateTime(date: Date): string {
  const time = date.toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Seoul',
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  return `${kstDate(date)} ${time}`
}

/** Compact exact KST minute for operational tables; keep the year across years. */
export function kstCompactDateTime(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );
  return `${values.year}.${values.month}.${values.day} ${values.hour}:${values.minute}`;
}

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/**
 * API display labels for activity/created/updated timestamps; months/years use 30/365 days.
 * Treat future activity as clock skew and display the localized equivalent of "just now".
 */
export function kstRelativeTime(date: Date, now = new Date()): string {
  const elapsed = Math.max(0, now.getTime() - date.getTime())

  if (elapsed < MINUTE) return '방금 전'
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)}분 전`
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)}시간 전`
  if (elapsed < DAY * 2) return '어제'
  if (elapsed < DAY * 7) return `${Math.floor(elapsed / DAY)}일 전`
  if (elapsed < DAY * 30) return `${Math.floor(elapsed / (DAY * 7))}주 전`
  if (elapsed < DAY * 365) return `${Math.floor(elapsed / (DAY * 30))}개월 전`

  return `${Math.floor(elapsed / (DAY * 365))}년 전`
}

const KST_OFFSET = 9 * HOUR;

/** `<input type="datetime-local">` 에 넣는 한국 시간. 저장은 UTC ms 로 한다. */
export function kstInputValue(time: number | null | undefined): string {
  return time == null
    ? ""
    : new Date(time + KST_OFFSET).toISOString().slice(0, 16);
}
/** 관리자가 적은 한국 시간을 UTC ms 로 바꾼다. 비웠거나 잘못된 값은 null. */
export function kstInputToTime(value: string): number | null {
  const time = Date.parse(`${value}:00+09:00`);
  return Number.isNaN(time) ? null : time;
}
/** 한국 날짜가 바뀌는 자정의 UTC ms. `days` 만큼 옮긴다. */
export function kstMidnight(now: number, days = 0): number {
  return (
    Math.floor((now + KST_OFFSET) / DAY) * DAY - KST_OFFSET + days * DAY
  );
}
/** 짧은 날짜. 올해가 아니면 연도를 붙인다. 예: '12.25' */
export function kstShortDate(time: number, now = Date.now()): string {
  const [year, month, day] = kstInputValue(time).slice(0, 10).split("-");
  const date = `${Number(month)}.${Number(day)}`;
  return year === kstInputValue(now).slice(0, 4) ? date : `${year}.${date}`;
}
