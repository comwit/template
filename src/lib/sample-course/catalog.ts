import {
  formatDuration,
  formatMoney,
  formatRating,
  youtubeVideoId,
  type BannerView,
  type CategoryView,
  type CourseSummary,
  type CourseView,
  type InstructorView,
  type LessonView,
  type NoticeView,
  type ProductView,
  type SectionView,
} from "@/lib/course";
import type { ImageAsset } from "@/lib/image";
import type { SampleLesson } from "./items";
import {
  banners as bannerItems,
  bundles,
  categories as groups,
  courses as items,
  notices as noticeItems,
  pictureSizes,
  teachers,
} from "./items";

function picture(file: string): ImageAsset {
  const [width, height] = pictureSizes[file] ?? [1280, 720];
  return { url: `/sample/${file}`, width, height };
}
function pricing(price: number, sale?: number) {
  const salePrice = sale ?? price;
  const discounted = salePrice < price;
  return {
    price,
    discountPrice: sale ?? null,
    salePrice,
    priceLabel: formatMoney(salePrice),
    originalPriceLabel: discounted ? formatMoney(price) : null,
    discountRate: discounted
      ? Math.round(((price - salePrice) / price) * 100)
      : 0,
    discountEndsLabel: null,
    discountEndsAt: null,
    isFree: salePrice === 0,
  };
}
const published = {
  status: "published",
  statusLabel: "공개",
  createdLabel: "",
  publishedLabel: "",
} as const;
const levels = {
  beginner: "입문",
  intermediate: "중급",
  advanced: "고급",
} as const;

const categories: CategoryView[] = groups.map(({ id, name }) => ({
  id,
  slug: id,
  name,
}));
const instructors: InstructorView[] = teachers.map((teacher) => ({
  ...teacher,
  image: picture(teacher.image),
}));

const total = (lessons: SampleLesson[]) =>
  lessons.reduce((sum, lesson) => sum + lesson.minutes * 60, 0);
function presentVideo(url: string | undefined): LessonView["video"] {
  if (!url) return null;
  const embedId = youtubeVideoId(url);
  return { provider: embedId ? "youtube" : "url", url, embedId };
}

const courses: CourseView[] = items.map((item) => {
  const sections: SectionView[] = item.sections.map((section, s) => ({
    id: `${item.id}-${s + 1}`,
    title: section.title,
    position: s,
    durationSeconds: total(section.lessons),
    durationLabel: formatDuration(total(section.lessons)),
    lessons: section.lessons.map((lesson, l) => ({
      id: `${item.id}-${s + 1}-${l + 1}`,
      sectionId: `${item.id}-${s + 1}`,
      title: lesson.title,
      // 저장된 레슨과 같은 순서 값(섹션마다 1000칸)을 쓴다.
      position: s * 1000 + l,
      video: presentVideo(lesson.video),
      hasVideo: Boolean(lesson.video),
      durationSeconds: lesson.minutes * 60,
      durationLabel: formatDuration(lesson.minutes * 60),
      isPreview: lesson.preview ?? false,
      content: lesson.content,
    })),
  }));
  const seconds = total(item.sections.flatMap((section) => section.lessons));
  const instructor =
    instructors.find((teacher) => teacher.id === item.teacher) ?? null;
  return {
    id: item.id,
    slug: item.id,
    title: item.title,
    summary: item.summary,
    description: item.description,
    thumbnail: picture(item.image),
    categoryId: item.category,
    categoryName: categories.find((c) => c.id === item.category)?.name ?? null,
    instructorId: item.teacher,
    instructorName: instructor?.name ?? null,
    instructor,
    level: item.level,
    levelLabel: levels[item.level],
    ...pricing(item.price, item.sale),
    ...published,
    lessonCount: sections.flatMap((section) => section.lessons).length,
    totalDurationSeconds: seconds,
    totalDurationLabel: formatDuration(seconds),
    enrollmentCount: 0,
    rating: null,
    ratingLabel: formatRating(0, 0),
    reviewCount: 0,
    sections,
    enrollment: null,
  };
});

const products: ProductView[] = bundles.map((bundle) => ({
  id: bundle.id,
  slug: bundle.id,
  title: bundle.title,
  summary: bundle.summary,
  description: bundle.description,
  thumbnail: picture(bundle.image),
  categoryId: bundle.category,
  categoryName: categories.find((c) => c.id === bundle.category)?.name ?? null,
  kind: "bundle",
  kindLabel: "강의 묶음",
  ...pricing(bundle.price, bundle.sale),
  ...published,
  downloadLimit: null,
  fileCount: 0,
  courseCount: bundle.courses.length,
  purchaseCount: 0,
  files: [],
  courses: courses
    .filter((course) => bundle.courses.includes(course.id))
    .map(({ id, title, slug, thumbnail, lessonCount }) => ({
      id,
      title,
      slug,
      thumbnail,
      lessonCount,
    })),
  purchase: null,
}));

const banners: BannerView[] = bannerItems.map((banner, position) => ({
  id: `banner-${position + 1}`,
  title: banner.title,
  headline: banner.title,
  text: banner.text,
  color: banner.color,
  image: picture(banner.image),
  linkUrl: banner.course ? `/courses/${banner.course}` : "/courses",
  position,
  active: true,
  startsLabel: null,
  endsLabel: null,
  startsAt: null,
  endsAt: null,
}));
const notices: NoticeView[] = noticeItems.map((notice, index) => ({
  id: `notice-${index + 1}`,
  ...notice,
  ...published,
}));

/** 화면, 테스트, 스토리, `pnpm seed:catalog` 가 함께 쓰는 견본 내용. */
export const sampleData = {
  categories,
  instructors,
  courses,
  products,
  banners,
  notices,
};

/** 목록에 나가는 요약. 상세 전용 칸은 뺀다. */
export function courseSummary({
  description: _description,
  instructor: _instructor,
  sections: _sections,
  enrollment: _enrollment,
  ...summary
}: CourseView): CourseSummary {
  return summary;
}
/** 공개 상세처럼 미리보기 레슨의 영상과 자료만 남긴다. */
export const publicSections = (sections: SectionView[]): SectionView[] =>
  sections.map((section) => ({
    ...section,
    lessons: section.lessons.map((lesson) =>
      lesson.isPreview ? lesson : { ...lesson, video: null, content: "" },
    ),
  }));
