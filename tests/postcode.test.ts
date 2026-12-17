import { expect, it } from "vitest";
import { formatPostcode, type PostcodeResult } from "@/lib/postcode";
const result: PostcodeResult = {
  zonecode: "12345",
  userSelectedType: "R",
  roadAddress: "예시시 예시로 1",
  jibunAddress: "예시시 예시동 1-1",
  bname: "예시동",
  buildingName: "예시아파트",
  apartment: "Y",
};
it("고른 주소 종류대로 우편번호와 주소 한 줄을 만든다", () => {
  expect(formatPostcode(result)).toEqual({
    postalCode: "12345",
    address: "예시시 예시로 1 (예시동, 예시아파트)",
  });
  expect(formatPostcode({ ...result, apartment: "N" }).address).toBe(
    "예시시 예시로 1 (예시동)",
  );
  expect(
    formatPostcode({ ...result, apartment: "N", bname: "예시면" }).address,
  ).toBe("예시시 예시로 1");
  expect(formatPostcode({ ...result, userSelectedType: "J" }).address).toBe(
    "예시시 예시동 1-1",
  );
  expect(formatPostcode({ ...result, roadAddress: "" }).address).toBe(
    "예시시 예시동 1-1",
  );
});
