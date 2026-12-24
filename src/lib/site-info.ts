/** 플랫폼 이름과 운영자 정보. 화면 제목, 앱 이름, 공유 문구, 하단 정보가 모두 여기서 나온다. 열기 전에 실제 정보로 바꾼다. */
export const siteInfo = {
  name: "강의 플랫폼",
  /** 검색 결과와 공유 미리보기에 나오는 한 문장. */
  description: "",
  company: "상호",
  owner: "홍길동",
  businessNumber: "000-00-00000",
  mailOrderNumber: "0000-지역-0000",
  address: "사업장 주소",
  /** 문의를 받는 시간. 하단에 나온다. 비우면 나오지 않는다. */
  hours: "평일 10:00–18:00",
  phone: "00-0000-0000",
  email: "hello@example.com",
} as const;
