# Page Layer

## Location
`services/{service}/page/{route}/`

## Structure

**Always split page into separate section files.** Don't put everything in one file.

```
page/{route}/
  ├── index.tsx           # Compose sections only
  ├── hero-section.tsx
  ├── features-section.tsx
  └── cta-section.tsx
```

- `index.tsx` imports and arranges sections
- Each section is its own file
- Keeps code organized and maintainable

## Layout

```
page/layout/
  ├── index.tsx       # Async Server Component: awaits basic getMe()
  ├── client.tsx      # Client: hydration adapter (no user subscription)
  └── content.tsx     # Optional child: user subscriptions + App UI
```

- Admin is split structurally: the shared `/admin/layout.tsx` is metadata-only;
  public `login` is outside `(dashboard)`. Only `(dashboard)/layout.tsx` mounts
  the guarded server `AdminLayout` and console chrome. Do not branch on pathname
  to hide a shared shell; public-prefix rewrites differ between server and browser.
- The app-router service wrapper renders `<Suspense fallback={null}>` above the async service layout. Keep the installed session API inside this boundary; do not rerun auth scaffolding.
- Server component (`index.tsx`): awaits basic `getMe()` and passes `initialUser: User | null` to the client adapter. Only Better Auth session/user fields belong in this result.
- Client component (`client.tsx`): only calls `useUser.hydrate({ me: { data: initialUser } })` and renders children. Keep normal user-hook subscriptions, account effects, and interactive UI in child components (e.g. `content.tsx`). This prevents user mutations from rerendering the adapter and replaying an old server seed after logout. Consumers read `state.me.data` without initiating another load.
- The auth boundary has no skeleton or anonymous shell. Separate member/profile/business table data loads lazily through separate queries after the user is known; see `state.ai.md`.
- Session errors propagate; `null` means confirmed anonymous. Keep server guards for protected routes and API authorization.
- Root Layout is `src/lib/layout/` (`index.tsx` server + `client.tsx`; globals: StateProvider, OverlayProvider, `Toaster` from `@/lib/components/ui/toast`)

## Rules
- `'use client'` required (except for layout server components)
- Use `<img />` (do not use `<Image />`)
- For internal routing, use `<Link>` from `next/link` (do not use `<a>`). External links (`http://`, `https://`, `mailto:`, `tel:`, `#anchor`) may use `<a>`
- Do not import API directly → go through state
- Select actions as the complete collection: `actions: state.actions`. Never use `useDomain((state) => state.actions.method)` or alias individual action methods inside the selector; partial selection of the actions proxy can cause a Runtime TypeError.
- layout/index.tsx is a server component, layout/client.tsx is a client component
- Resolve basic auth on the server below the null Suspense boundary; do not bootstrap it from `useEffect` or an initial selector `.load()`.
- Domain-data Suspense boundaries use a skeleton shaped like the content it replaces (same blocks, sizes and gaps), never `null`. Only the service-root auth boundary uses `null`.
- **No client-side data processing** → do all processing in the API:
  - No aggregation like `.filter().length`, `.reduce()` → group/sum in the API
  - No status filtering like `.filter(o => o.status === 'x')` → where conditions in the API
  - No slicing like `.slice(0, N)` → use limit/order by in the API
  - Reason: with pagination, you only have current-page data, which produces incorrect numbers; processing partial (not whole) data is always wrong

## Storybook

- Read [`.storybook/stories/.ai.md`](../../.storybook/stories/.ai.md) before page work.
- Maintain page stories with real service layouts in `src/stories/{service}/`.
- Group by course/admin user type, then page/state. Do not create standalone component/layout stories or a `/design` route.
- **Mock only the API boundary.** Use real state/query/action, pages, and layouts. Do not inject store state to simulate loading, empty, or error screens. Only `PreviewState` session hydration or the layout's server-auth `initialUser` receives a fixed fixture.

## Design

- **[Storybook design guide](../../.storybook/stories/design-system/design.mdx) is the design source of truth. Read its MDX source first** before page work and **update it first** when design direction changes. Keep it concise and user-facing, with Korean principles and shared theme specimens. Course screen previews remain in `src/stories/`. Developer-only theme instructions live in `.storybook/stories/.ai.md`. Keep design documentation there instead of creating a separate `design.md`.
- Every design element needs a purpose: hierarchy, understanding, action, state feedback, or brand impression. Remove elements whose absence leaves meaning and usability unchanged.
- Until the project defines its own principles, follow the design guide. Public landing pages use **one message per section**, expressed as **a large statement and a supporting visual**. Avoid habitual eyebrows, subtitles, and helper captions.
- Use `text-soft-foreground` for body copy and descriptions. Reserve `text-muted-foreground` for supporting dates, counts, authors, and field help unnecessary for the core task.
- Components follow the token system: **override `:root` in the project theme block of `src/app/globals.css` to update the whole app**. Do not edit installed `src/app/comwit-tokens.css`; add new tokens in `globals.css`.
- Pair surfaces/text with `bg-X`/`text-X-foreground`. Use purpose-specific typography (`text-display-*`/`title-*`/`body`/`caption`) and radius/shadow tokens such as `shadow-card`.
- **Use existing tokens:** `bg-[color:var(--primary)]` → `bg-primary`, `text-[14px]` → `text-label`, `shadow-[var(--shadow-card)]` → `shadow-card`.
- **Avoid raw hex/arbitrary values where practical, but they are allowed** for one-off decoration, third-party brands, runtime values (`w-[var(--radix-popover-trigger-width)]`), and layout values (`max-h-[280px]`). Promote them to `@theme` tokens when they repeat; do not force single-file colors into global tokens.

## UI Components

- **UI source is installed by comwit-ui.** `src/lib/components/ui/*`, `popup.tsx`, `interaction.ts`, `overlay-motion.tsx`, `ui-text.ts`, and `utils/cn.ts` are CLI-installed source powered by `@comwit/ui`. Configuration lives in root `comwit.json`.
- **Read each component file before using it.** Its header documents parts, props, and examples.
- **Install missing components before building them:** check `pnpm ui list`, then `pnpm ui add <name>`. Compose existing components only for controls missing from the registry. Gallery: https://library.comwit.io/ui/components
- Installed files are project-owned and editable, but change appearance through `globals.css` tokens first. `pnpm ui add <name> --overwrite` replaces local edits.
- **Labels:** default labels, screen-reader names, and picker date locale are centralized in the Korean resource `src/lib/ui-text.ts`. Edit it for app-wide defaults; use `labels`/`placeholder`/`title` props for individual screens.
- **No native interactive elements (enforced by Oxlint):** `<button>`, `<input>`, `<select>`, and `<textarea>` are forbidden by `custom/no-native-interactive` in `src/services/**/*.tsx`, except `_components` folders. Use installed components:
  - Actions/inputs: `Button`, `Chip`, `Input`, `InputGroup`, `Textarea`, `TextField` (label/help/error), `Form` (react-hook-form), `Select`, `Autocomplete`, `Checkbox`, `RadioGroup`, `Switch`, `SegmentedControl`.
  - Dates/rich text: `DatePicker`, `TimePicker`, `MonthPicker`, `Calendar`, `ToolbarEditor` for writing and `MarkdownViewer` for showing what it saved. Course descriptions, lesson materials, notices, questions and comments are stored as markdown strings: never store or render HTML (`dangerouslySetInnerHTML` is not used). Bind the editor with `defaultValue` + `value` + `onChange`; `QNA_TOOLBAR` and `isBlankMarkdown` in `@/lib/markdown-content` serve short community text.
  - Overlays: `Dialog`, `Sheet`, `BottomSheet` (drag to dismiss), `Popover`, `DropdownMenu`, and `popup.confirm`/`popup.alert`/`popup.sheet` from `@/lib/popup`.
  - Notifications: `toast` from `@/lib/components/ui/toast` (never import `sonner` directly), `Alert`.
  - Display/data: `Card`, `Badge`, `Avatar`, `Skeleton`, `EmptyState`, `Separator`, `Tabs`, `Accordion`, `Collapsible`, `Table`, `DataTable` (server pagination), `Pagination`, `Pager`.
  - The app shell is installed: bottom tabs, back bars and page transitions on phones, the full header on desktop. Preserve it and the checkout, learn (player) and account navigation when branding.
- Import scroll chrome (`ScrollChromeProvider`/`useScrollChrome`) and `useMobile` from `@comwit/ui`; they have no installed source files.
- **Admin pages:** `@/services/admin/_components` contains only admin compositions: responsive `AdminShell`, `AdminPage`/`AdminSection`/`AdminPageHeader`, `AdminStatCard`/`AdminChartCard`/`AdminCharts`, `AdminDefinitionList`, `AdminListRow`, `AdminReasonDialog`, and card surface classes such as `adminCard`. Reuse UI controls (`TextField` + `Input`, `Chip`, `Avatar`, `EmptyState`, `DataTable`, etc.).
- **Date/time inputs & bottom sheets**: `<Input type="date">` renders the shared `DatePicker` internally while keeping input-style `value` / `defaultValue`, `onChange(event)`, form submission/reset, and `min` / `max` / `required`. Use `DatePicker` directly for its string-valued `onChange`, locale, or picker labels. `DatePicker` / `TimePicker` / `MonthPicker` auto-switch desktop Popover ↔ mobile bottom sheet via `useMobile`. For imperative mobile sheets/confirms use `popup.sheet` / `popup.confirm` / `popup.alert`.
- Tailwind v4
- **Text wrap**: prefer the `text-balance` option (`text-wrap: balance`) for headings/short text to keep lines evenly balanced
- **Animation**: Tailwind CSS animations by default. For complex effects, use `motion` from `motion/react` (avoid relayout: prefer scale, translate, opacity over x, y, width, height)
- Use regular `<img>` tags (NOT Next.js `<Image>` component)
- For initial design: use Unsplash images (`https://images.unsplash.com/...`)
- Icons: prefer `@comwit/ui/icons` and `/icons/animated` for new common UI. Existing admin screens retain their `lucide-react` icons; do not replace admin UI merely to change its icon package.

## Image Uploads

이미지는 **업로드 전 클라에서 리사이즈**하고, **`ImageAsset { url, width, height, thumb? }` 하나로 통일**해서 저장한다. (리사이즈 유틸 `resizeImageVariants`·`resizeImage` 와 `ImageAsset` 타입은 `@/lib/image`.)

- **강의 썸네일·강사 사진·배너 이미지는 `resizeImageVariants()`** — 본 이미지(긴 변 1600px) + 썸네일(480px)을 webp 로 만든다. 원본을 그대로 올리지 않는다. 한 장만 필요한 곳(프로필 등)은 `resizeImage()`.
- 저장 형태는 `ImageAsset` 로 통일. 리사이즈 결과의 `width`/`height` 를 그대로 넣는다. (DB `image` 칼럼 = `JSON.stringify(ImageAsset)` — repository 규약 참고, 여러 장은 `ImageAsset[]`)
- **썸네일은 서버가 묶는다.** 썸네일 업로드를 먼저 완료하고 본 이미지 `complete` 때 그 id 를 넘기면 서버가 `thumb` 를 기록한다. 클라에서 `{ ...image, thumb }` 로 붙이면 저장 검증(기록한 JSON 과 문자열 비교)에 걸린다.
- 표시: 카드·목록·내 강의실은 `<img src={image.thumb ?? image.url} width={image.width} height={image.height} loading="lazy" decoding="async" />`, 상세 갤러리는 `image.url`. width/height 를 넘겨 **레이아웃 시프트(CLS) 방지**. 갤러리 첫 장은 이미 받아 둔 `thumb` 를 배경으로 깔고 `url` 을 덮으면 목록 → 상세 전환 때 깜빡이지 않는다.
- 레이어: **리사이즈·PUT 업로드는 클라(page)**, **presign·complete 는 api 레이어(server action)** → state 액션으로 연결. 어드민 강의 편집의 썸네일 업로드가 기준 구현이다.
- 모바일 안전: EXIF 회전 고정 + 디코드-단계 다운샘플 + webp 인코딩을 유틸이 처리하므로 폰 사진도 그대로 넘기면 된다.
- 서버 시드가 필요하면 같은 규격(1600px + 480px thumb, webp)으로 만든 ImageAsset 을 저장한다.

```tsx
import { resizeImageVariants, uploadPresignedImage, type ImageAsset } from "@/lib/image"

// 1) 클라에서 본 이미지 + 썸네일 생성
const { full, thumb } = await resizeImageVariants(file)
// 2) 썸네일 먼저: presign → PUT → complete (state 액션 경유, 내부적으로 api → Comwit Cloud)
const thumbTicket = await media.actions.prepare(thumb.blob.type)
await uploadPresignedImage(thumbTicket, thumb.blob)
await media.actions.complete(thumbTicket.id, thumb.width, thumb.height)
// 3) 본 이미지: complete 에 썸네일 id 를 넘기면 서버가 ImageAsset.thumb 로 묶어 돌려준다
const ticket = await media.actions.prepare(full.blob.type)
await uploadPresignedImage(ticket, full.blob)
const image: ImageAsset = await media.actions.complete(ticket.id, full.width, full.height, thumbTicket.id)
```

## How to Use Domain State

### Import domain state

```tsx
import { useDomain } from "@/services/{service}/state/{domain}";
import type { DomainType } from "@/services/{service}/state/{domain}";
```

### Rules

- One domain hook call per file
- No destructuring - use namespace style
- Access via `domain.field` and `domain.actions.method()`
- When the view owns an initial query, start it inside the selector: `.suspend(arg)` for SEO screens (server-rendered, cached on return), `.load(arg)` elsewhere (`state.ai.md` → Read queries). Do not trigger the initial load with `useEffect`.
- Select a query field without `.suspend()`/`.load()` only when a state action intentionally owns loading.
- When checkout `prepare()` must finish before `pay()`, await its return value in the action sequence. Do not start payment from an effect watching an intermediate state field.

### Example

```tsx
// Good: One call, namespace style
const product = useProduct((state) => ({
  products: state.products.suspend({ page: state.page }),
  actions: state.actions,
}));

// Bad: Multiple calls for same domain
const products = useProduct((state) => state.products);
const actions = useProduct((state) => state.actions);

// Bad: Destructuring
const { products, actions } = useProduct();
```

### Using query data

`.suspend()` returns only once the query has data (or, for a seeded detail, its
seed — `state.ai.md` → Detail seed), so the view renders data directly. The
`<Suspense>` fallback covers the first load and an `error.tsx` covers a failed
first load.

```tsx
const product = useProduct((state) => ({
  products: state.products.suspend({ page: state.page }),
  actions: state.actions,
}));

// isError — a background refetch failed; the cached data is still there
if (product.products.isError) return <Error error={product.products.error} />

// data — actual data
return product.products.data.items.map((p) => <Card key={p.id} product={p} />)
```

`isFetching` is `true` while a background request (refetch after a cached
paint, or a new page) is in flight. The existing data stays on screen as it
is — no skeleton and no dimming. For pagination and
filters keep the arg in the model, change it with an action, and give the
query `placeholderData: keepPreviousData` (`state.ai.md` → Pagination):

```tsx
function ProductList() {
  const product = useProduct((state) => ({
    products: state.products.suspend({ page: state.page }),
    actions: state.actions,
  }));

  return (
    <>
      <ul aria-busy={product.products.isFetching}>
        {product.products.data.items.map((p) => <Card key={p.id} product={p} />)}
      </ul>
      <Pagination
        currentPage={product.products.data.page}
        totalPages={product.products.data.totalPages}
        onPageChange={product.actions.setPage}
      />
    </>
  )
}
```

> `.suspend()` first load → Suspense fallback · revisit with cache → paints at once, `isFetching` in the background · arg change with `keepPreviousData` → keeps the old data, `isFetching` until the new page arrives · seeded detail → paints the list item at once, `isPartial` until the upgrade lands

## Lists — static shell, list in its own boundary

A list screen keeps its title and fixed copy in the shell and renders the
data-driven part (filters fed by data, items, pager) through `.suspend()`
inside its own `<Suspense>`. The fallback is a skeleton of the list only, so
the title and copy never move.

```tsx
// app/(app)/(top-level)/products/page.tsx — Server Component
export default function Page() {
  return (
    <Products>                                  {/* client shell: <main> + <h1> + copy */}
      <Suspense fallback={<ProductListSkeleton />}>
        <ProductList />                         {/* client: list.suspend(...) + cards + pager */}
      </Suspense>
    </Products>
  )
}
```

- Pages under the service layout SSR the list on direct visits (SEO), and in-app revisits paint from the query cache.
- The shell renders `children` where the list goes; it reads no query.
- The skeleton mirrors the list's own blocks (filter row, card rows) with the same classes for spacing, and reads no state.
- List cards are plain `<Link>`s to the canonical detail URL; the detail query's `seed` derives its first paint from this list (`state.ai.md` → Detail seed). No `onClick` action.

Course reference: `src/app/(app)/(top-level)/courses/page.tsx` + `page/courses/` (`Courses` shell,
`CourseList`, `CourseListSkeleton`); products, notices and the account lists follow
the same split.

## Detail Pages — one route, one view, one resource

Public detail pages need SSR for SEO **and** must open instantly from a card.
One canonical route with a static body and one Client Component with one
`.suspend(id)` cover both; the model's `seed` decides what that read paints.

| Entry | What `.suspend(id)` sees | Result |
|---|---|---|
| Direct visit, refresh, shared link, bots | nothing | suspends; SSR in the same request, streamed into the client cache |
| Soft nav from a list that holds the item | the list item via `seed` | paints at once (`isPartial: true`); the full detail upgrades in the background |
| Soft nav without list data | nothing | skeleton, then client fetch |

```tsx
// page/post-detail/index.tsx — the only view
"use client";
import { keepPreviousKey } from "@/lib/state";
import { useParams } from "next/navigation";

export function PostDetailRoute() {
  const { id } = useParams<{ id?: string }>();
  return <PostDetail postId={id} />;
}

export default function PostDetail({ postId }: { postId: string | undefined }) {
  const post = usePost((state) => ({
    detail: state.detail.suspend(postId ?? keepPreviousKey),
    actions: state.actions,
  }));
  if (postId == null && !post.detail.data && !post.detail.isSuccess) return null;
  if (!post.detail.data) return <PostNotFound />;  // null from the upgrade or SSR → not found
  const full = post.detail.isPartial ? null : post.detail.data;
  return (
    <main>
      {full ? <PostJsonLd post={full} /> : null}   {/* structured data from the query, full result only */}
      <h1>{post.detail.data.title}</h1>            {/* list fields: always there */}
      {full ? <PostBody body={full.body} /> : <PostBodyBones />}
      <Suspense fallback={<CommentsBones />}>
        <PostComments postId={post.detail.data.id} />           {/* separate query, own boundary */}
      </Suspense>
    </main>
  );
}

// any post card: a plain link
<Link href={`/posts/${post.id}`}>
```

- On Back, a detail screen can still be visible after `useParams()` has lost its ID. Pass
  `id ?? keepPreviousKey` to `.suspend()` so the same hook keeps its committed detail through
  the exit. Pass the rendered item's ID to child queries. A real ID change must still load that ID.
- The route file (`src/app/.ai.md` → Data routes) has a static body: `generateMetadata` is its only server read and returns noindex for a missing item; the body never `await`s. Metadata streams and does not block soft navigation; a server await in the body does.
- Branch on `isPartial`, not on field checks. While partial, `data` is the list item plus optional detail-only fields (`state.ai.md` → Detail seed), so detail-only areas render bones; the full result renders everything. A story that opens the detail from a list with the API blocked must still show the seeded fields.
- Only `detail` may `.suspend()` in the view's own selector. Any other `.suspend()` there blocks the whole page whenever its cache is empty. Read it in a child component behind its own `<Suspense>` with a bone fallback so the body paints first.
- Not-found is `data === null` from the query (`queryFn` resolves `null`), rendered by the view. A failed upgrade keeps the seeded content with `isError`; without data, the segment's `error.tsx` covers a failed first load.
- The route's Suspense fallback is the detail skeleton, never `null`.

Course reference: `courses/[id]` with `page/course-detail/` and `products/[id]` with
`page/product-detail/`. The catalog model's `detail` and `product` queries declare `seed`
from its `list` and `products` queries (`CourseSummary` / `ProductSummary` → `CourseView` /
`ProductView`); the views branch on `isPartial`. Reviews are a separate `reviews` query
in their own section.

### Pages behind login

Account pages (orders, purchases) do not need SEO, so they may read with `.load()` and show their
skeleton while `isLoading`; handle a signed-out result with the login link. Client-driven reads such
as a quote that changes with user input also use `.load()`.

Course reference: the account lists read with `.suspend()` inside their own `<Suspense>`; the
service layout renders them with the session on the server, and a signed-out first load throws to
the `account/error.tsx` of its route group, which offers the login link.

<!-- app-setup:routing -->
## Mobile App Detail UI (app-setup installed)

For mobile details, this section replaces the general SSR Detail Pages / hydration examples above. Render one shared detail component from the one canonical route, using `detail.suspend(id ?? keepPreviousKey)` as described in `state.ai.md`.

- **Back navigation** keeps the outgoing detail on its own key when route params disappear. Use the rendered item’s ID for child queries and actions.
- **Seeded navigation (`isPartial: true`):** the list item is on screen at once. Render the summary fields and skeletons for the detail-only areas (body, permissions UI, comments) until the upgrade settles; keep the content visible during that upgrade — `isFetching` is never a reason for a full skeleton.
- **Full result (`isPartial: false`):** render everything. `data === null` is the confirmed not-found state and replaces the content; render JSON-LD only here, from the query data.
- **Empty cache:** the route's `<Suspense fallback={<PostSkeleton />}>` covers the first core-resource request. Direct visits resolve that same read on the server; in-app navigation without list data resolves it on the client.
- **Independent sections:** reviews, related posts and other detail-only queries load separately and show section skeletons. Never add their `.suspend()` reads to the core detail selector; put them behind child Suspense boundaries or use `.load()` with local loading UI.

```tsx
// PostDetail reads the one resource; PostView receives it plus `full` (null while partial).
// The route file already rendered <DetailScreen>; the view renders body content only.
function PostView({ post, full }: { post: PostSummary & Partial<Post>; full: Post | null }) {
  return (
    <>
      {full ? <PostJsonLd post={full} /> : null}
      <PostHeader post={post} />
      {full ? <PostBody body={full.body} /> : <PostBodySkeleton />}
      <PostReviews id={post.id} /> {/* Own .load() query and section loading/error UI. */}
    </>
  )
}
```

Handle confirmed not-found/permission results before content so deleted or inaccessible items do not remain visible. On a transient upgrade failure (`isError` with data still present), keep the content with a retry indicator; without usable data, show the error screen. `.suspend()` without a seed can throw query errors, so give route/section error boundaries the same domain-aware policy. Suspense fallbacks are simple skeletons and never read the failing resource themselves.

### Screen shell and back navigation

- `AppScreen` and `DetailScreen` (`@/lib/components/ui/app-screen`) are the page's transition boundary (`SsgoiPageBoundary`), not just its app bar. Exactly one per page, as the page's top-most element: tabs use `<AppScreen>` (`SiteHeader` already owns the top edge), details `<DetailScreen fallback="/posts">`, and `(entry)` screens that own their top edge `<AppScreen>` with no `bar` (boundary only: no app bar, no safe-area spacing). A screen gets an app bar only when it passes `bar="tab" | "back" | "sheet"`. Render it in the route file (or the one page component the route renders) with the page's `Suspense` inside, so loading and error states keep the same screen and back button. Never nest screens, wrap one in a `<div>`, or put one inside a Suspense fallback.
- Choose the logical parent for `fallback`: the built-in back button goes back within the app, or replaces with that parent on direct entry/reload.
- Defaults are tab `flow`, detail `reveal` (hide on scroll down, return on scroll up), and sheet `pinned`. Override `appBarBehavior` only when needed. `className` lands on the boundary element itself (background, `min-h`, bottom padding), so the background moves with the page during OUT.
- Temporary compose/selection screens use `DetailScreen variant="sheet"` for a close button. Add a matching `sheet()` rule through `appTransitions` in the shell's `transitions` prop; both helpers come from `@/lib/components/ui/page-transition`.
- For a full-bleed hero, use `DetailScreen variant="floating"` (`AppScreen bar="floating"`): no app-bar surface or top spacing, only a glass back button over the content that stays inside the screen. Do not position your own fixed back button; `position: fixed` escapes the app column on wide viewports. Keep the shell's single scroller and navigation provider; the installed components handle safe areas and scroll behavior.
- The app bar of `AppScreen` is filled with the page background, not glass: body text scrolling under a see-through bar overlaps its title. Recolor it through `--background`; do not make it transparent again.
- Group controls by route lifetime. Keep tab-only headers and install banners in `TabShell top`, never above the scroller in `AppShell top`. On detail routes keep one scroll-responsive back bar.
- Keep the full-width BottomNav root transparent, without a border, extra backdrop or tap blocker. Only its glass capsule paints over the scrolling content. Its sticky flow box already reserves the bottom inset and room for the last item. Keep icons above the lens and avoid a second selection scale.
- A persistent detail action (수강 신청) belongs at the end of the full-height detail body, outside short sections. Use `position: sticky; bottom: 0` in the app scroller and count the safe area once. A fixed child of a transformed transition boundary anchors to the moving content and jumps on long pages.
- Test tab → tab, a scrolled list → detail → Back, and direct-entry fallback. Check the first and last animation frames. Keep a stable provider/config, one scroller, default scroll lock and automatic restoration. If a navigation reloads the document, check the RSC network response separately before changing scroll behavior.

All shell UI (AppShell, TabShell, AppGroupLayout, AppScreen, app bar, BottomNav, glass, transitions, bottom sheets) is installed comwit-ui source in `@/lib/components/ui`. Group and persistent layouts render `AppGroupLayout` (see Mobile App Route Groups in `src/app/.ai.md`). `layout/` holds the tab list (`app-tabs.ts`), PWA banner; the header is `_components/site-header.tsx`. Do not recreate shells, app bars, or tab bars; edit appearance through installed files and `src/app/globals.css` tokens.

**Tip — navigate, then scroll.** For a requested section jump, wait for the destination transition to finish and its target to mount, then scroll the actual app scroller with `behavior: 'smooth'` (respect reduced motion). Read `useSsgoiTransition()` from `@ssgoi/react` in an app-service component under the existing shell (SSGOI stays inside `src/services/app`); wait for that navigation's `transitioning` → `idle`, not an initial idle snapshot or an arbitrary timeout. Consume the scroll request once, discard it if navigation changes, and leave ordinary back-scroll restoration to SSGOI.

### Course screens

- `.course-page` sets the width and padding of every list, detail and account screen. Do not repeat them with utilities.
- `SiteHeader desktopOnly` goes in `(detail)` and `(entry)`. Phones show the back bar there. Width decides through `globals.css`, so the server HTML is already right.
- Course and material details put the enrol button in `.course-action-bar` on phones and under the title on desktop, from one `action` value. Give such a route `className="course-action-screen"`.
- Give `SelectValue` its label as children. Left empty, the label disappears from a list while it leaves the screen.
- Account lists sit inside `MemberOnly`, which asks a signed-out visitor to log in without calling the list.
- A hidden screen stays mounted. Pause video and timers in an effect cleanup.

For data wiring, follow Mobile App Detail State in `state.ai.md`.
<!-- /app-setup:routing -->
