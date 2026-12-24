import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { v7 as uuid } from "uuid";
import type { Database } from "@/server/db";
import * as schema from "@/server/db/schema";
import { sampleData } from "@/lib/sample-course";

const context = vi.hoisted(() => ({ db: null as Database | null }));
vi.mock("@/server/db", () => ({ getDb: async () => context.db! }));
vi.mock("@/server/config", () => ({
  config: { COMWIT_STORAGE_PUBLIC_BASE_URL: "https://assets.invalid" },
}));
vi.mock("@/server/storage", () => ({}));
vi.mock("@/server/payments", () => ({}));
import { samplePhotos, seedCatalog } from "../scripts/seed/catalog";
import {
  catalogRepository,
  contentRepository,
  productRepository,
} from "@/server/repository";
import {
  presentBanner,
  presentCourseDetail,
  presentNotice,
  presentProductDetail,
} from "@/server/course/presenters";

let dir: string;
let client: Client;
beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), "course-seed-test-"));
  client = createClient({ url: `file:${join(dir, "db.sqlite")}` });
  context.db = drizzle(client, { schema }) as unknown as Database;
  await migrate(context.db, { migrationsFolder: "./migrations" });
});
afterEach(() => {
  client.close();
  rmSync(dir, { recursive: true, force: true });
});

/** 업로드를 마친 상태: media_assets 가 ready 여야 저장 검증을 통과한다. */
async function uploaded() {
  const photos: Record<string, { url: string; width: number; height: number }> =
    {};
  for (const [key, { folder, file }] of Object.entries(samplePhotos())) {
    const storageKey = `${folder}/${file.split("/").pop()}`;
    photos[key] = {
      url: "https://assets.invalid/" + storageKey,
      width: 900,
      height: 900,
    };
    await context.db!.insert(schema.mediaAssets).values({
      id: uuid(),
      storageKey,
      status: "ready",
      image: JSON.stringify(photos[key]),
      ownerId: "sample-seed",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }
  return photos;
}
const everything = { search: "", status: "" };
const all = { page: 1, limit: 100 };
const publicCourses = () =>
  catalogRepository.findPublic(
    { search: "", category: "", level: "", sort: "latest" },
    all,
  );
/** 저장된 id 를 견본의 주소로, 사진을 견본의 주소로 되돌리고 날짜·크기처럼 옮기면 달라지는 값을 뺀다. */
async function visible(view: unknown) {
  const names = new Map<string, string>();
  for (const { id, slug } of await catalogRepository.findCategories())
    names.set(id, slug);
  for (const row of await catalogRepository.findInstructors())
    names.set(
      row.id,
      sampleData.instructors.find((item) => item.name === row.name)!.id,
    );
  for (const { id } of (await catalogRepository.findAll(everything, all)).items) {
    const course = await catalogRepository.findById(id);
    names.set(id, course.slug);
    course.sections.forEach((section, s) => {
      names.set(section.id, `${course.slug}-${s + 1}`);
      section.lessons.forEach((lesson, l) =>
        names.set(lesson.id, `${course.slug}-${s + 1}-${l + 1}`),
      );
    });
  }
  for (const { id, slug } of (await productRepository.findAll(everything, all))
    .items)
    names.set(id, slug);
  let text = JSON.stringify(view).replaceAll(
    /https:\/\/assets\.invalid\/\w+\//g,
    "/sample/",
  );
  for (const [id, name] of names) text = text.replaceAll(id, name);
  const changing = ["width", "height", "createdLabel", "publishedLabel"];
  return JSON.parse(text, (key, value) =>
    changing.includes(key) ? undefined : value,
  );
}

it("moves the whole sample platform so the live screens show the same content", async () => {
  const { courses, products, banners, notices, categories } = sampleData;
  expect(await seedCatalog(await uploaded())).toEqual({
    added: courses.length,
    bannersKept: false,
    noticesKept: false,
  });
  // 순서, 가격, 강사, 커리큘럼, 레슨 자료까지 모두 같아야 한다.
  const listed = (await publicCourses()).items;
  const details = await Promise.all(
    listed.map(async ({ id }) =>
      presentCourseDetail(await catalogRepository.findById(id, true), "full"),
    ),
  );
  expect(await visible(details)).toEqual(await visible(courses));
  expect(
    await visible(
      await Promise.all(
        (
          await productRepository.findPublic(
            { search: "", category: "", kind: "", sort: "latest" },
            all,
          )
        ).items.map(async ({ id }) =>
          presentProductDetail(await productRepository.findById(id, true)),
        ),
      ),
    ),
  ).toEqual(await visible(products));
  // 배너와 공지의 id 는 견본에서 순서로 붙인 것이라 비교에서 뺀다.
  const content = async (items: { id: string }[]) =>
    (await visible(items)).map(({ id: _id, ...item }: { id: string }) => item);
  expect(
    await content((await contentRepository.findBanners(true)).map(presentBanner)),
  ).toEqual(await content(banners));
  expect(
    await content(
      (await contentRepository.findNotices(everything, all, true)).items.map(
        presentNotice,
      ),
    ),
  ).toEqual(await content(notices));
  expect(
    (await catalogRepository.findCategories()).map((c) => c.slug),
  ).toEqual(categories.map((c) => c.slug));
});

it("keeps the owner's edits when it runs again", async () => {
  const photos = await uploaded();
  await seedCatalog(photos);
  const [{ id }] = (await publicCourses()).items;
  const course = presentCourseDetail(await catalogRepository.findById(id), "full");
  await catalogRepository.save(
    {
      ...course,
      title: "운영자가 고친 강의",
      sections: course.sections.map((section) => ({
        ...section,
        lessons: section.lessons.map(({ video, ...lesson }) => ({
          ...lesson,
          video: video && { provider: video.provider, url: video.url },
        })),
      })),
    },
    "owner",
  );
  // 배너가 둘 이상이면 하나를 지워, 다시 옮겨도 되살아나지 않는지 본다. 견본의 배너와 공지 수에 기대지 않는다.
  const banners = await contentRepository.findBanners();
  if (banners.length > 1)
    await contentRepository.removeBanner(banners[0].id, "owner");
  const left = banners.length > 1 ? banners.length - 1 : banners.length;

  expect(await seedCatalog(photos)).toEqual({
    added: 0,
    bannersKept: left > 0,
    noticesKept: sampleData.notices.length > 0,
  });
  expect((await catalogRepository.findById(id)).title).toBe("운영자가 고친 강의");
  expect(await contentRepository.findBanners()).toHaveLength(left);
  expect((await catalogRepository.findInstructors()).length).toBe(
    sampleData.instructors.length,
  );
});
