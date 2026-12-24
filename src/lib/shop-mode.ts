/**
 * 견본 상점인지 여부. 기본은 견본이다. 견본 상품을 보여 주고 장바구니와 주문은 이 브라우저에만 남긴다.
 *
 * 실제로 팔기 시작할 때는 `open-shop` 스킬을 따른다. DB·저장소를 연결하고 견본을 그대로 옮긴 다음
 * `NEXT_PUBLIC_SHOP_MODE=live` 를 넣으면 `src/services/app/state/source.ts` 가 견본 대신 실제 API 를 고른다.
 */
export const sampleShop = process.env.NEXT_PUBLIC_SHOP_MODE !== "live";
