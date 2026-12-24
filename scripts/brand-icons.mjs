// 정사각형 로고 사진 한 장으로 파비콘과 앱 아이콘을 모두 만든다: pnpm brand:icons <사진>
// 사진은 1024px 이상, 그림이 가운데 80% 안에 들어오게 준비한다(휴대폰이 둥글게 자른다).
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const source = process.argv[2];
if (!source) throw new Error("사용법: pnpm brand:icons <정사각형 사진>");
const icon = (size) =>
  sharp(source).resize(size, size, { fit: "cover" }).ensureAlpha().png();
for (const [file, size] of [
  ["src/app/icon.png", 512],
  ["src/app/apple-icon.png", 180],
  ["public/pwa/apple-icon.png", 180],
  ["public/pwa/icon-192.png", 192],
  ["public/pwa/icon-512.png", 512],
  ["public/pwa/icon-maskable.png", 512],
])
  await icon(size).toFile(file);

// favicon.ico 는 PNG 한 장을 담은 ICO 다. Next 는 투명도가 있는 PNG 만 읽는다.
const png = await icon(48).toBuffer();
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header[6] = header[7] = 48;
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(png.length, 14);
header.writeUInt32LE(22, 18);
writeFileSync("src/app/favicon.ico", Buffer.concat([header, png]));
console.log("파비콘과 앱 아이콘을 만들었습니다.");
