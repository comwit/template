/** 견본 수강 신청과 진도를 이 브라우저에 남긴다. 저장을 막은 브라우저나 미리보기 창에서는 이 탭이 열려 있는 동안만 기억한다. */
const memory = new Map<string, string>();

export function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  let saved = memory.get(key) ?? null;
  try {
    saved ??= localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    // 저장이 막혔거나 깨진 값이면 빈 상태로 시작한다.
    return fallback;
  }
}

export function write(key: string, value: unknown) {
  const next = JSON.stringify(value);
  try {
    localStorage.setItem(key, next);
    memory.delete(key);
  } catch {
    memory.set(key, next);
  }
}
