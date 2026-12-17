/**
 * 다음(카카오) 우편번호 서비스. 키 없이 쓰는 공개 스크립트이며 검색할 때만 불러온다.
 * 예전 주소인 t1.daumcdn.net은 2026년 말에 끝난다. https://postcode.map.kakao.com/guide
 */
const SCRIPT_URL =
  "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";

export type PostcodeResult = {
  zonecode: string;
  /** 고객이 고른 주소 종류. R은 도로명, J는 지번이다. */
  userSelectedType: "R" | "J";
  roadAddress: string;
  jibunAddress: string;
  bname: string;
  buildingName: string;
  apartment: "Y" | "N";
};
type PostcodeConstructor = new (options: {
  width: string;
  height: string;
  oncomplete(result: PostcodeResult): void;
}) => { embed(element: HTMLElement): void };
type PostcodeWindow = Window & { kakao?: { Postcode?: PostcodeConstructor } };

export function loadPostcode(): Promise<PostcodeConstructor> {
  const ready = () => (window as PostcodeWindow).kakao?.Postcode;
  const loaded = ready();
  if (loaded) return Promise.resolve(loaded);
  return new Promise((resolve, reject) => {
    const selector = "script[data-postcode]";
    const script =
      document.querySelector<HTMLScriptElement>(selector) ??
      document.createElement("script");
    const fail = () => {
      // 실패한 태그를 지워야 다시 눌렀을 때 새로 불러온다.
      script.remove();
      reject(new Error("POSTCODE_UNAVAILABLE"));
    };
    script.addEventListener("load", () => {
      const constructor = ready();
      if (constructor) resolve(constructor);
      else fail();
    });
    script.addEventListener("error", fail);
    if (!script.isConnected) {
      script.src = SCRIPT_URL;
      script.async = true;
      script.dataset.postcode = "";
      document.head.append(script);
    }
  });
}

/** 택배 송장에 적을 주소 한 줄. 도로명은 동 이름과 아파트 이름을 괄호로 덧붙인다. */
export function formatPostcode(result: PostcodeResult): {
  postalCode: string;
  address: string;
} {
  if (result.userSelectedType === "J" || !result.roadAddress)
    return {
      postalCode: result.zonecode,
      address: result.jibunAddress || result.roadAddress,
    };
  const extra = [
    /[동로가]$/.test(result.bname) ? result.bname : "",
    result.apartment === "Y" ? result.buildingName : "",
  ].filter(Boolean);
  return {
    postalCode: result.zonecode,
    address: `${result.roadAddress}${extra.length ? ` (${extra.join(", ")})` : ""}`,
  };
}
