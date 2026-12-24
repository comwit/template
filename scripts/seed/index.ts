import "server-only";
import { samplePhotos, seedCatalog, SEED_OWNER } from "./catalog";
import { uploadImage, uploadImageSet } from "./images";

try {
  const photos = samplePhotos();
  // 올린 사진은 기록해 두고 다시 실행할 때 건너뛴다.
  const uploaded = await uploadImageSet(
    Object.fromEntries(
      Object.entries(photos).map(([key, { file }]) => [key, file]),
    ),
    ".agents/state/seed-photos.json",
    (file, key) => uploadImage(SEED_OWNER, photos[key].folder, file),
  );
  const { added, bannersKept, noticesKept } = await seedCatalog(uploaded);
  console.log(
    `강의 ${added}개를 새로 등록했습니다. ` +
      (bannersKept
        ? "배너가 있어 그대로 두었습니다. "
        : "배너도 등록했습니다. ") +
      (noticesKept ? "공지가 있어 그대로 두었습니다." : "공지도 등록했습니다."),
  );
} catch (error) {
  console.error(
    "견본 강의를 옮기지 못했습니다. DB·Storage 연결과 마이그레이션을 확인한 뒤 다시 실행하세요. 이미 옮긴 것은 건너뜁니다.",
  );
  // DB 오류에는 연결 정보가 섞일 수 있어 종류만 남긴다.
  console.error(error instanceof Error ? error.name : "UnknownError");
  process.exitCode = 1;
}
