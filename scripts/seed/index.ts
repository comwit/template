import "server-only";
import { samplePhotos, seedCatalog, SEED_OWNER } from "./catalog";
import { uploadImageSet, uploadProductImage } from "./images";

try {
  // 올린 사진은 기록해 두고 다시 실행할 때 건너뛴다.
  const photos = await uploadImageSet(
    samplePhotos(),
    ".agents/state/seed-photos.json",
    (file) => uploadProductImage(SEED_OWNER, file),
  );
  const { added, homeKept, contentAdded } = await seedCatalog(photos);
  console.log(
    `상품 ${added}개를 새로 등록했습니다. ` +
      (homeKept
        ? "저장된 홈 구성이 있어 그대로 두었습니다."
        : "홈 배너와 구성도 저장했습니다.") +
      ` 이벤트·쿠폰·공지 같은 콘텐츠는 ${contentAdded}개를 새로 넣었습니다.`,
  );
} catch (error) {
  console.error(
    "견본 상품을 옮기지 못했습니다. DB·Storage 연결과 마이그레이션을 확인한 뒤 다시 실행하세요. 이미 옮긴 것은 건너뜁니다.",
  );
  // DB 오류에는 연결 정보가 섞일 수 있어 종류만 남긴다.
  console.error(error instanceof Error ? error.name : "UnknownError");
  process.exitCode = 1;
}
