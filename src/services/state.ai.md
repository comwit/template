# State layer — usage guide

How this template uses `@comwit/state`. `StateProvider` is already set up, so public screens read
server data with `.suspend()`. Full API: https://library.comwit.io/state/llms.txt

## Make a domain

```text
src/services/{service}/state/{domain}/
  types.ts        → State + Actions types (write first)
  model.ts        → model() with queries and plain fields
  actions/*.ts    → action() classes
  index.ts        → create() hook
```

```ts
// types.ts
export type ProductState = { products: Query<Pageable<Product>, { page: number }>; page: number }
export type ProductActions = { setPage(page: number): void }
```

```ts
// model.ts
export const product = model<ProductState>({
  products: query<Pageable<Product>, { page: number }>({ initialData: emptyPage<Product>(), queryFn: ({ page }) => api.product.findAll({ page, limit: 20 }) }),
  page: 1,
})
```

```ts
// actions/load.ts
export const loadActions = action<Pick<ProductActions, 'setPage'>>(({ state }) => {
  class LoadActions {
    private model = state(product)
    setPage(page: number) { this.model.page = page }
  }
  return new LoadActions()
})
```

```ts
// index.ts
export * from './types'
export const useProduct = create<ProductState, ProductActions>(product, { actions: [loadActions, …] })
```

```tsx
// screen
const product = useProduct((s) => ({ products: s.products.suspend({ page: s.page }), actions: s.actions }))
```

- Keep related list, detail, stats, filters, and local UI state in one domain.
- Always pass a selector and select `actions` whole. Do not pick single action methods.
- UI event handlers call one action; actions own side effects and cross-domain access.

## Read queries

```tsx
// Public/SEO screens: rendered on the server, painted from cache on return.
const detail = useProduct((s) => s.detail.suspend(id))

// Everything else may use .load(): renders isLoading first, requests after commit.
const quote = useCheckout((s) => s.quote.load({ code }))

// Passive. Never starts a request.
const cached = useProduct((s) => s.products)
```

- `Query<T, Arg, Seed?>`: remote query state; the third generic is a detail seed (Detail seed below).
  `Query.Infinite<T, Arg>`: cursor/infinite query.
- Plain values: client-owned reactive state.
- Use `.suspend()` where server HTML matters (SEO: public lists and details). Other screens (behind
  login, client-driven reads) may use `.load()`.
- Local resources are read with `.load()`; server-rendered reads stay plain `query()`.
- Do not start an initial load from `useEffect`.

### Screens with `.suspend()`

```tsx
// page.tsx
<Suspense fallback={<ProductListSkeleton />}>
  <ProductList />
</Suspense>
```

The fallback is a skeleton shaped like the content.

### Pagination with `keepPreviousData`

```ts
products: query<Pageable<Product>, { page: number }>({
  …
  placeholderData: keepPreviousData,
}),
```

```tsx
function ProductList() {
  const product = useProduct((s) => ({ products: s.products.suspend({ page: s.page }), actions: s.actions }))
  return (
    <Grid items={product.products.data.items} aria-busy={product.products.isFetching} … >
      <Pagination currentPage={product.products.data.page} onPageChange={product.actions.setPage} />
    </Grid>
  )
}
```

A new page keeps the current list on screen unchanged (`isFetching: true`) instead of showing the skeleton. Do not dim it.

## Detail seed

The detail query declares its seed from the list in the same model. The same `.suspend(id)` then
serves every entry: a direct visit suspends and streams; in-app navigation from the list paints the
list item at once (`isPartial: true`) and upgrades to the full detail in the background.

A seed works with both `.load()` and `.suspend()`. While a seed exists, `.suspend()` behaves like
`.load()`: it does not throw a promise, it paints the seed and fetches the full detail after commit.

```ts
// types.ts — the list item is the seed; detail-only fields are optional while partial
detail: Query<ProductDetail | null, string, ProductSummary>

// model.ts
detail: query<ProductDetail | null, string, ProductSummary>({
  initialData: null,
  queryFn: (id) => api.product.findById(id), // resolves null for a missing item instead of throwing
  seed: (id, { state }: QuerySeedContext<ProductState>) => state.products.data.items.find((p) => p.id === id),
}),
```

```tsx
import { keepPreviousKey } from '@/lib/state'

const detail = useProduct((s) => s.detail.suspend(id ?? keepPreviousKey))
if (id == null && !detail.data && !detail.isSuccess) return null
if (!detail.data) return <ProductNotFound />              // null from the upgrade or SSR = not found
if (detail.isPartial) return <ProductView summary={detail.data} />          // ProductSummary & Partial<ProductDetail>
return <ProductView summary={detail.data} reviews={detail.data.reviews} /> // ProductDetail
```

- During a route exit, `keepPreviousKey` keeps the last key committed by this reader, including
  an in-flight seed upgrade. With no committed key it returns the idle initial state without a request.
  Use a separate hook for each reader. Passing `undefined` directly still selects the undefined key.
- `seed` runs during render and must be pure: read only this model's own state, never write; return
  `undefined` when the list does not hold the id. Its type may only name fields of the full value.
- A full result always wins over a seed. A rejected upgrade
  keeps the seed with `isError: true`; an upgrade that resolves `null` is not-found.
- One model per resource: the seed source is the detail's own list. A screen that needs several
  resources calls each resource's hook; a seed never reads another model.
- Actions take the id and patch the detail only when it holds a full result; never write detail-only data into a partial key.
- Load reviews and related items in a child component with its own `<Suspense>` or `.load()`.

## Actions and decorators

Decorate actions instead of copying guards, toasts, and concurrency checks into each method:

```ts
import { action, Authorized, Debounce, OnError, Queue } from '@comwit/state'
import { toast } from '@/lib/components/ui/toast'
import { popup } from '@/lib/popup'
import type { AppContext } from '@/lib/state'
import { RequireLogin } from '../../user/decorators'
import { user } from '../../user/model'

const toastError = (error: unknown) => toast.error(error instanceof Error ? error.message : '문제가 생겼어요')

export const productActions = action<ProductActions, AppContext>(({ state }) => {
  class ProductActions {
    private model = state(product)

    @RequireLogin
    @OnError(toastError)
    async like(id: string) {
      const item = this.model.products.data.items.find((p) => p.id === id)
      if (item) item.isLiked = true
      try {
        await api.product.like(id)
      } catch (error) {
        if (item) item.isLiked = false
        throw error
      }
    }

    @Authorized({
      when: () => !!state(user).me.data?.emailVerified,
      onDeny: () => popup.alert({ description: '이메일 인증 후 이용할 수 있어요' }),
    })
    @Queue('drop')
    @OnError(toastError)
    async remove(id: string) {
      if (!(await popup.confirm({ title: '삭제할까요?', description: '되돌릴 수 없어요', destructive: true }))) return
      await api.product.remove(id)
      await this.model.products.refetch()
    }

    @Debounce(300)
    search(keyword: string) { … }
  }
  return new ProductActions()
})
```

- `.query(arg?)`, `.refetch()`, `.set(data, { arg })`, `.nextFetch()`.
- Built-ins: `@OnError`, `@OnSuccess`, `@Authorized`, `@Debounce`, `@Throttle`, `@Retry`, `@Queue`,
  `@Log`, `@Validate`. Decorators run outer to inner.
- Read other domains with `state(model)` inside the action, not as arguments.

## Custom decorators with `intercept`

```ts
// state/user/decorators.ts
import { intercept } from '@comwit/state'
import { popup } from '@/lib/popup'
import type { AppContext } from '@/lib/state'
import { user } from './model'

export const RequireLogin = intercept<AppContext>(({ state, context }) => ({
  intercept: async (execute, args) => {
    if (state(user).me.data) return execute(...args)
    if (await popup.confirm({ title: '로그인이 필요해요', description: '로그인 페이지로 이동할까요?' })) context.router.push('/login')
  },
}))
```

Put `@RequireLogin` on a method, or on the class to guard every method.

## State updates

Call actions from event handlers. Do not call a mutating action or assign model state during render.

## Auth

```tsx
useUser.hydrate({ me: { data: initialUser } }) // service-root client adapter only; anonymous = { data: null }
```

Elsewhere read `s.me.data`. Load profile or member tables with their own query once `me` is known.

## Other features

- Derived state: `computed()` or model `derive` getters.
- Validation: model `rules`; read `$validation`.
- Persistence: `persist({ key, defaultValue, storage?, debounceMs? })`. Memory updates at once; storage writes after 300ms
  (`debounceMs: 0` writes every change) and flushes on page leave.
- URL state: `searchParam({ key, type?, defaultValue? })`.
- History: `history: true`; use `$history.undo()` / `redo()`.

## Delivery checklist

- SEO screens use `.suspend()` inside `<Suspense>` with a shaped skeleton; other screens may use
  `.load()` with a shaped skeleton for `isLoading`.
- Use `keepPreviousData` only where showing the previous page is intentional. For the public catalog, read the page and filters from the route and never show the previous category under a new selection.
- The detail query declares `seed` from its own list; views branch on `isPartial`; cards are plain links.
- Guards, error toasts, and concurrency are decorators (`@RequireLogin`, `@Authorized`, `@OnError`,
  `@Queue`), not repeated `if` blocks.
- CRUD rolls back failed optimistic writes and refetches related queries.
- No action or model assignment runs during render.

## Full references

- https://library.comwit.io/state/llms.txt
- https://library.comwit.io/state/llm/query.txt
- https://library.comwit.io/state/llm/decorator.txt

<!-- app-setup:detail-state -->
## Mobile App Detail State (app-setup installed)

For mobile detail screens, this section replaces the general detail hydration/selector-loading examples above. Keep the service-root auth hydration contract unchanged.

**Use one ID-keyed detail resource and let the model declare its seed. The shared detail view reads `detail.suspend(id ?? keepPreviousKey)`.**

```ts
// types.ts — PostSummary is the list item; Post adds the detail-only fields.
export type PostState = {
  list: Query<Pageable<PostSummary>, { page: number }>
  detail: Query<Post | null, string, PostSummary>
}

// model.ts
export const post = model<PostState>({
  list: query<Pageable<PostSummary>, { page: number }>({ initialData: emptyPage<PostSummary>(), queryFn: ({ page }) => api.post.findAll({ page, limit: 20 }) }),
  detail: query<Post | null, string, PostSummary>({
    initialData: null,
    queryFn: (id) => api.post.findById(id), // resolves null for a missing post instead of throwing
    seed: (id, { state }: QuerySeedContext<PostState>) => state.list.data.items.find((item) => item.id === id),
  }),
})
```

```tsx
import { keepPreviousKey } from '@/lib/state'

// The same Client Component serves every entry: direct visit and in-app navigation.
function PostDetail({ id }: { id: string | undefined }) {
  const post = usePost((state) => ({ detail: state.detail.suspend(id ?? keepPreviousKey), actions: state.actions }))
  if (id == null && !post.detail.data && !post.detail.isSuccess) return null
  if (!post.detail.data) return <PostNotFound />
  const full = post.detail.isPartial ? null : post.detail.data // null while only the seed is on screen
  return <PostView post={post.detail.data} full={full} />
}
```

- On exit the router may drop the ID while the screen remains visible. `keepPreviousKey` retains the key committed by this hook without fetching. With no previous key the query stays idle. A real ID change or a confirmed null still takes effect.
- `seed` runs during render and must be pure: it reads only this model's own state (a read-only snapshot) and returns `undefined` when the model holds nothing for the key. Its type is the third generic of `query()`/`Query<>` and may only name fields of the full value with the same types; while `isPartial` is `true`, `data` is `PostSummary & Partial<Post>`. Keep one model per resource: the detail's seed source (its list) lives in the same model, and a screen that needs several resources calls each resource's hook.
- A seed works with both `.load()` and `.suspend()`. While a seed exists, `.suspend(id)` behaves like `.load(id)` and does not throw a promise: it paints the seed (`isPartial: true`, `isFetching: true`, `staleTime` ignored) and the upgrade runs after commit. A full result always wins over its seed. An upgrade that resolves `null` gives `data === null`, `isPartial: false` → not-found; a rejected upgrade keeps the seed with `isError: true` → keep the content and offer retry. Make `queryFn` resolve `null` for a missing item instead of throwing.
- Actions take the entity id (`like(id)`) and patch the detail only when that id holds a full result; never write detail-only data into a partial key — the seed follows the list row.
- Reviews, related items and other independent detail-only resources use separate `.load()` queries, or a child component's `.suspend()` behind its own `<Suspense>`. They must not suspend the core detail selector.
- Local resources are read with `.load()`; server-rendered reads stay plain `query()`.
- For SSR, keep `StateProvider`'s `useServerInsertedHTML` integration and the root import of `src/lib/server-action/ssr-bridge.ts`. The service API facade executes the query in the server request, and resolved query data streams into the browser cache. Use an explicit `<Suspense>` below `StateProvider`. Data must be JSON-serializable.
- Pass only the ID to the detail view. Do not pass `initialPost` or call `usePost.hydrate()` for mobile details. The existing basic-auth adapter still uses its own hydration contract.

See Mobile App Route Groups in `src/app/.ai.md` for the route file and Mobile App Detail UI in `page.ai.md` for loading/error boundaries.
<!-- /app-setup:detail-state -->
