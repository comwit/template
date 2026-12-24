"use client";
import Link from "next/link";
import type { CourseSummary } from "@/lib/course";
import { Skeleton } from "@/lib/components/ui/skeleton";

/**
 * 강의 카드(홈·목록 공용). 평범한 `<Link>` 다. 상세 첫 화면은 catalog 모델의 `seed` 가 이 목록 항목으로 그린다.
 */
export function CourseCard({ course }: { course: CourseSummary }) {
  const image = course.thumbnail;
  return (
    <Link href={`/courses/${course.id}`} className="block">
      <div className="aspect-video w-full overflow-hidden rounded-card bg-muted">
        {image ? (
          <img
            src={image.thumb ?? image.url}
            width={image.width}
            height={image.height}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        ) : null}
      </div>
      <p className="mt-3 line-clamp-2 text-title-md">{course.title}</p>
      <p className="mt-1 text-body-sm text-muted-foreground">
        {[course.instructorName, course.levelLabel, course.totalDurationLabel]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <p className="mt-2 text-label">
        {course.priceLabel}
        {course.originalPriceLabel ? (
          <span className="ml-2 text-body-sm text-muted-foreground line-through">
            {course.originalPriceLabel}
          </span>
        ) : null}
      </p>
    </Link>
  );
}

/** CourseCard 와 같은 자리·크기의 뼈대. */
export function CourseCardBones() {
  return (
    <div aria-hidden>
      <Skeleton className="aspect-video w-full rounded-card" />
      <Skeleton className="mt-3 h-6 w-3/4" />
      <Skeleton className="mt-1 h-4 w-1/2" />
      <Skeleton className="mt-2 h-5 w-20" />
    </div>
  );
}
