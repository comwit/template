"use client";

import { useCatalog } from "@/services/app/state/catalog";
import type { CourseFilter } from "@/lib/course";
import { courseText } from "@/lib/ui-text";
import { Input } from "@/lib/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/lib/components/ui/select";
import { Pager } from "@/lib/components/ui/pager";
import { EmptyState } from "@/lib/components/ui/empty-state";
import { CourseCard } from "@/services/app/_components/course-card";

// 읽는 상태: useCatalog list(.suspend — 필터·페이지는 모델의 filter/page), categories(.suspend).
// 둘 다 `.suspend()` 라 직접 진입·봇은 같은 요청에서 SSR 된 목록을 받는다(SEO). 다른 화면에 갔다가 돌아오면
// 같은 인자의 캐시가 있어 기다리지 않고 바로 그리고, 커밋 뒤 백그라운드로 다시 받는다.
// 필터·페이지는 모델에 있어 다른 화면에 갔다 와도 그대로다(같은 인자 캐시로 바로 그림). 바꾸면 keepPreviousData 로
// 지금 목록을 그대로 둔다(state.ai.md).
// 카드는 평범한 <Link>. 상세 query 의 `seed` 가 이 목록 항목을 찾아 상세 첫 화면을 바로 그린다(state.ai.md → Detail seed).
// 선택 상자의 글자는 SelectValue 에 직접 넣는다. 비워 두면 상세로 넘어가는 동안 나가는 목록에서 글자가 사라진다.
const ALL = "all";
const SORTS = [
  { value: "latest", label: "최신순" },
  { value: "popular", label: "인기순" },
  { value: "rating", label: "평점순" },
  { value: "price_asc", label: "낮은 가격순" },
  { value: "price_desc", label: "높은 가격순" },
] as const;

export function CourseList() {
  const catalog = useCatalog((state) => ({
    list: state.list.suspend({
      filter: state.filter,
      pageable: { page: state.page, limit: 20 },
    }),
    filter: state.filter,
    categories: state.categories.suspend(),
    actions: state.actions,
  }));
  const list = catalog.list;
  const change = (filter: Partial<CourseFilter>) =>
    catalog.actions.setFilter(filter);

  return (
    <>
      <div className="mt-6 flex flex-wrap gap-2">
        <Input
          placeholder={courseText.search}
          defaultValue={catalog.filter.search}
          onKeyDown={(event) => {
            if (event.key === "Enter") change({ search: event.currentTarget.value });
          }}
          className="w-60 max-md:w-full"
        />
        <Select
          value={catalog.filter.category || ALL}
          onValueChange={(value) => change({ category: value === ALL ? "" : value })}
        >
          <SelectTrigger>
            <SelectValue placeholder={courseText.all}>
              {catalog.categories.data.find(
                (category) => category.slug === catalog.filter.category,
              )?.name ?? courseText.all}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{courseText.all}</SelectItem>
            {catalog.categories.data.map((category) => (
              <SelectItem key={category.id} value={category.slug}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={catalog.filter.sort}
          onValueChange={(value) =>
            change({ sort: value as (typeof SORTS)[number]["value"] })
          }
        >
          <SelectTrigger>
            <SelectValue>
              {SORTS.find((sort) => sort.value === catalog.filter.sort)?.label}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {SORTS.map((sort) => (
              <SelectItem key={sort.value} value={sort.value}>
                {sort.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {list.isError ? (
        <p className="mt-8 text-body text-destructive">{list.error}</p>
      ) : list.data.items.length === 0 ? (
        <EmptyState className="mt-8" title={courseText.empty} />
      ) : (
        <ul aria-busy={list.isFetching} className="course-grid mt-8">
          {list.data.items.map((course) => (
            <li key={course.id}>
              <CourseCard course={course} />
            </li>
          ))}
        </ul>
      )}

      <Pager
        page={list.data.page}
        totalPages={list.data.totalPages}
        onChange={(page) => catalog.actions.setPage(page)}
      />
    </>
  );
}
