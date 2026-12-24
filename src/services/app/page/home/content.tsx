"use client";
import Link from "next/link";
import { useCatalog } from "@/services/app/state/catalog";
import { useContent } from "@/services/app/state/content";
import { CourseCard } from "@/services/app/_components/course-card";
import { BannerRail } from "./banner-rail";

// 읽는 상태: useContent banners(.suspend), useCatalog categories(.suspend)·list(.suspend, 기본 조건 첫 8개).
// 홈의 목록은 강의 목록 화면과 인자가 달라 캐시 키도 따로다. 카드는 평범한 링크이고 상세는 모델의 seed 가 그린다.
const LATEST = {
  filter: { search: "", category: "", level: "", sort: "latest" },
  pageable: { page: 1, limit: 8 },
} as const;

export function HomeContent() {
  const banners = useContent((state) => state.banners.suspend()).data;
  const catalog = useCatalog((state) => ({
    categories: state.categories.suspend(),
    list: state.list.suspend(LATEST),
    actions: state.actions,
  }));
  const courses = catalog.list.data.items;
  return (
    <>
      {banners.length > 0 && <BannerRail banners={banners} />}
      {catalog.categories.data.length > 0 && (
        <nav aria-label="강의 분야" className="course-categories">
          {[{ id: "", slug: "", name: "전체" }, ...catalog.categories.data].map(
            (category) => (
              <Link
                key={category.id}
                href="/courses"
                onClick={() =>
                  catalog.actions.setFilter({ category: category.slug })
                }
              >
                {category.name}
              </Link>
            ),
          )}
        </nav>
      )}
      {courses.length > 0 && (
        <section className="course-section">
          <h2>새로 열린 강의</h2>
          <ul className="course-grid">
            {courses.map((course) => (
              <li key={course.id}>
                <CourseCard course={course} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
