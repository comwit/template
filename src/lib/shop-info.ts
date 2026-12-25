/** 가게 이름과 정보. 화면 제목, 앱 이름, 공유 문구, 하단 정보가 모두 여기서 나온다. 판매를 시작하기 전에 실제 정보로 바꾼다. */
export const shopInfo = {
  name: "쇼핑몰",
  /** 검색 결과와 공유 미리보기에 나오는 한 문장. */
  description: "",
  company: "상호",
  owner: "홍길동",
  businessNumber: "000-00-00000",
  mailOrderNumber: "0000-지역-0000",
  address: "가게 주소",
  /** 하단에 나온다. 비우면 나오지 않는다. */
  hours: "평일 10:00–18:00",
  phone: "00-0000-0000",
  email: "hello@example.com",
} as const;

/**
 * 리뷰에 함께 적는 업종 항목 한 칸.
 * `options` 는 고르는 칸이고, `unit` 은 숫자를 적는 칸이다. `ranges` 가 있으면 그 구간으로 걸러 본다.
 */
export type ReviewField = {
  name: string;
  options?: readonly string[];
  unit?: string;
  min?: number;
  max?: number;
  ranges?: readonly { label: string; min: number; max: number }[];
};
/**
 * 리뷰에 함께 적는 항목. 업종에 맞게 채운다. 비워 두면 별점과 글, 사진만 받는다.
 * 예: `{ name: "사이즈", options: ["작아요", "잘 맞아요", "커요"] }`,
 * `{ name: "키", unit: "cm", min: 140, max: 210, ranges: [{ label: "165cm까지", min: 0, max: 165 }] }`
 */
export const reviewFields: readonly ReviewField[] = [];
