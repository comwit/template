import { createElement as h, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import DetailLayout from "@/app/(app)/(detail)/layout";
import EntryLayout from "@/app/(app)/(entry)/layout";
import TopLevelLayout from "@/app/(app)/(top-level)/layout";
import { DetailScreen } from "@/lib/components/ui/app-screen";
import { MemberOnly } from "@/services/app/_components/member-only";
import CourseDetail from "@/services/app/page/course-detail";
import { AppLayoutClient } from "@/services/app/page/layout/client";
import { APP_TABS } from "@/services/app/page/layout/app-tabs";
import { course } from "@/stories/fixtures";

const viewport = vi.hoisted(() => ({ isMobile: true, detected: true }));
const session = vi.hoisted(() => ({ me: null as { name: string } | null }));
vi.mock("@comwit/ui", async (load) => ({
  ...(await load<typeof import("@comwit/ui")>()),
  useMobile: () => viewport,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ back() {}, replace() {} }),
  usePathname: () => "/courses",
  useParams: () => ({}),
  useSelectedLayoutSegments: () => ["(top-level)", "courses"],
}));
vi.mock("@ssgoi/react", () => ({
  Ssgoi: ({ children }: { children: ReactNode }) => children,
  SsgoiPageBoundary: "div",
}));
vi.mock("@/services/app/state/user", () => ({
  useUser: Object.assign(
    (select: (state: unknown) => unknown) =>
      select({ me: { data: session.me } }),
    { hydrate() {} },
  ),
}));
vi.mock("@/services/app/state/catalog", () => ({
  useCatalog: () => ({
    detail: { data: { ...course, enrollment: null }, isPartial: false },
    reviews: { data: { items: [], total: 0, page: 1, totalPages: 1 } },
    actions: {},
  }),
}));

const render = (
  Layout: (props: { children: ReactNode }) => ReactNode,
  children: ReactNode,
) =>
  renderToStaticMarkup(
    h(AppLayoutClient, {
      initialUser: null,
      children: h(Layout, { children }),
    }),
  );
const detail = () =>
  render(
    DetailLayout,
    h(DetailScreen, {
      fallback: "/courses",
      className: "course-action-screen",
      children: h(CourseDetail, { courseId: course.id }),
    }),
  );

beforeEach(() => {
  viewport.isMobile = true;
  session.me = null;
});

it("keeps the header and tab bar in the tab group and gives other screens one back bar", () => {
  const tabs = render(TopLevelLayout, "list");
  expect(tabs).not.toContain('data-slot="app-shell-top"');
  expect(tabs).toMatch(
    /tab-shell-top.*course-header.*tab-shell-pages.*bottom-nav/,
  );
  for (const tab of APP_TABS) expect(tabs).toContain(`href="${tab.href}"`);
  for (const html of [detail(), render(EntryLayout, "login")]) {
    expect(html).toContain("course-header course-desktop-only");
    expect(html).not.toContain('data-slot="bottom-nav"');
  }
  expect(detail().match(/data-slot="app-bar"/g)).toHaveLength(1);
});

it("places enrolment in the bottom bar on phones and under the title on desktop", () => {
  const link = `href="/checkout/course/${course.id}"`;
  const phone = detail();
  expect(phone.split(link)).toHaveLength(2);
  expect(phone.indexOf("course-action-bar")).toBeLessThan(phone.indexOf(link));
  viewport.isMobile = false;
  const desktop = detail();
  expect(desktop.split(link)).toHaveLength(2);
  expect(desktop).not.toContain("course-action-bar");
  expect(desktop).not.toContain('data-slot="app-bar"');
  expect(render(TopLevelLayout, "list")).not.toContain(
    'data-slot="bottom-nav"',
  );
});

it("asks a signed-out visitor to log in without mounting the member list", () => {
  const List = vi.fn(() => "list");
  const page = () => renderToStaticMarkup(h(MemberOnly, null, h(List)));
  expect(page()).toContain('href="/login"');
  expect(List).not.toHaveBeenCalled();
  session.me = { name: "수강생" };
  expect(page()).toBe("list");
});
