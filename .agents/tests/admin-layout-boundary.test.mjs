import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import vm from 'node:vm'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'

const root = new URL('../../', import.meta.url)
const require = createRequire(import.meta.url)
const read = (name) => readFileSync(new URL(name, root), 'utf8')
const installedAuth = existsSync(new URL('src/server/auth/admin.ts', root))
const h = React.createElement
function load(name, mocks = {}, globals = {}) {
  const compiled = ts.transpileModule(read(name), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText
  const context = {
    exports: {},
    require: (id) => {
      if (Object.hasOwn(mocks, id)) return mocks[id]
      if (id.startsWith('.') || id.startsWith('@/'))
        throw Error(`Unexpected boundary dependency: ${id}`)
      return require(id)
    },
    process: { env: {} },
    ...globals,
  }
  vm.runInNewContext(compiled, context, { filename: name })
  return context.exports
}
const actualRoutes = load('src/lib/admin-routes.ts')
const publicRoot = '/운영실-회귀'
const routes = {
  ...actualRoutes,
  ADMIN_BASE_PATH: publicRoot,
  adminRoutes: {
    dashboard: publicRoot,
    login: publicRoot + '/login',
    account: publicRoot + '/account',
  },
}
const marker = ({ children }) =>
  h('section', { 'data-console': true }, children)
const sessionUser = {
  id: 'fixture-admin',
  role: 'admin',
  banned: false,
  email: 'admin@example.test',
}
function protectedLayout({
  session = { user: sessionUser },
  profile = { id: 'fixture-admin' },
  fail,
  sample = false,
} = {}) {
  let reads = 0
  const redirect = (url) => {
    throw Error(`REDIRECT:${url}`)
  }
  const mocks = {
    'next/navigation': { redirect },
    '@/lib/admin-routes': routes,
    // The sample site has no database: the layout must leave before reading a session.
    'next/server': { connection: async () => {} },
    '@/lib/course-mode': { sampleCourse: sample },
    '@/services/admin/api/user': {
      adminUser: {
        getMe: async () => {
          reads++
          if (fail) throw fail
          return profile
        },
      },
    },
    '@/server/auth/admin': {
      getAdminServerSession: async () => {
        if (fail) throw fail
        return session
      },
    },
    './client': { AdminLayoutClient: marker },
  }
  return {
    render: load('src/services/admin/page/layout/index.tsx', mocks).AdminLayout,
    get reads() {
      return reads
    },
  }
}

test('the sample site sends the admin address to the connect guide without reading a session', async () => {
  const layout = protectedLayout({ sample: true, fail: Error('no database') })
  await assert.rejects(
    layout.render({ children: h('main') }),
    new RegExp('REDIRECT:' + publicRoot + '/login'),
  )
  assert.equal(layout.reads, 0)
})

test('public login has no console/session ancestor under internal or rewritten entry', () => {
  // Loading this module fails if it imports the protected layout/session at all.
  const shared = load('src/app/(admin)/admin/layout.tsx')
  const login = load('src/app/(admin)/admin/login/page.tsx', {
    '@/services/admin/page/login': {
      default: () => h('form', { 'data-login': true }, 'Login'),
    },
  }).default
  for (const path of [
    '/admin/login',
    publicRoot + '/login',
    encodeURI(publicRoot) + '/login',
  ]) {
    const html = renderToStaticMarkup(h(shared.default, {}, h(login)))
    assert.equal(html, '<form data-login="true">Login</form>', path)
    assert.doesNotMatch(html, /data-console|<aside|<nav/)
  }
  assert.equal(
    existsSync(
      new URL('src/app/(admin)/admin/(dashboard)/login/page.tsx', root),
    ),
    false,
  )
  assert.equal(shared.metadata.robots.index, false)
})

test('only the dashboard group mounts the async guarded console below null Suspense', () => {
  const Console = () => null
  const Layout = load('src/app/(admin)/admin/(dashboard)/layout.tsx', {
    '@/services/admin/page/layout': { AdminLayout: Console },
  }).default
  const tree = Layout({ children: 'private' })
  assert.equal(tree.type, React.Suspense)
  assert.equal(tree.props.fallback, null)
  assert.equal(tree.props.children.type, Console)
  assert.equal(tree.props.children.props.children, 'private')
  for (const route of ['page.tsx', 'account/page.tsx']) {
    assert.ok(
      existsSync(new URL('src/app/(admin)/admin/(dashboard)/' + route, root)),
    )
  }
})

test('anonymous direct entry/refresh redirects before a console tree or user seed exists', async () => {
  const layout = protectedLayout({ session: null, profile: null })
  for (let request = 0; request < 2; request++) {
    await assert.rejects(layout.render({ children: 'private' }), {
      message: `REDIRECT:${routes.adminRoutes.login}`,
    })
  }
  if (installedAuth) assert.equal(layout.reads, 0)
})

test('valid admin renders the console, but session failures propagate rather than becoming login loops', async () => {
  const authorized = protectedLayout()
  const tree = await authorized.render({ children: 'private' })
  assert.match(renderToStaticMarkup(tree), /data-console/)
  assert.equal(authorized.reads, 1)
  const failure = Error('fixture session unavailable')
  await assert.rejects(
    protectedLayout({ fail: failure }).render({ children: 'private' }),
    failure,
  )
})

if (installedAuth) {
  test('getMe and protected layout agree for missing, normal-member, banned and valid admin sessions', async () => {
    for (const session of [
      null,
      {},
      { user: { ...sessionUser, role: undefined } },
      { user: { ...sessionUser, role: 'user' } },
      { user: { ...sessionUser, banned: true } },
      { user: sessionUser },
    ]) {
      const allowed =
        !!session?.user && session.user.role === 'admin' && !session.user.banned
      const { getMe } = load('src/services/admin/api/user/actions/get-me.ts', {
        '@/lib/utils': { createAction: (fn) => fn },
        '@/server/auth/admin': { getAdminServerSession: async () => session },
      })
      assert.equal((await getMe()) !== null, allowed)
      const layout = protectedLayout({ session })
      if (allowed) assert.ok(await layout.render({ children: 'private' }))
      else {
        await assert.rejects(
          layout.render({ children: 'private' }),
          /REDIRECT:/,
        )
        assert.equal(layout.reads, 0)
      }
    }
  })
}

function clientParts() {
  const model = {
    me: { data: { id: 'fixture-admin' } },
    actions: {
      signOut: async () => {
        model.me.data = null
      },
    },
  }
  const nav = []
  const useAdminUser = (selector) => selector(model)
  useAdminUser.hydrate = ({ me }) => {
    model.me.data = me.data
  }
  const Icon = () => null
  const icons = new Proxy({}, { get: () => Icon })
  const Content = load('src/services/admin/page/layout/content.tsx', {
    'next/navigation': {
      useRouter: () => ({
        replace: (url) => nav.push(url),
        refresh: () => nav.push('refresh'),
      }),
    },
    '@comwit/ui/icons': icons,
    'lucide-react': icons,
    '@/lib/components/brand-mark': { BrandMark: Icon },
    '@/lib/admin-routes': routes,
    '@/services/admin/state/user': { useAdminUser },
    '@/services/admin/_components': { AdminShell: marker },
  }).AdminLayoutContent
  const Adapter = load('src/services/admin/page/layout/client.tsx', {
    '@/services/admin/state/user': { useAdminUser },
    './content': { AdminLayoutContent: Content },
  }).AdminLayoutClient
  return { Content, Adapter, model, nav }
}

test('logout removes mounted console content without replaying the previous hydration seed', async () => {
  const { Content, Adapter, model, nav } = clientParts()
  assert.match(
    renderToStaticMarkup(
      h(Adapter, { initialUser: { id: 'fixture-admin' } }, 'private'),
    ),
    /data-console/,
  )
  await Content({ children: 'private' }).props.onSignOut()
  assert.equal(model.me.data, null)
  assert.equal(Content({ children: 'private' }), null)
  assert.deepEqual(nav, [])
  await assert.rejects(
    protectedLayout({ session: null, profile: null }).render({
      children: 'private',
    }),
    /REDIRECT:/,
  )
})

test('logout failure leaves the current console and navigation intact', async () => {
  const { Content, model, nav } = clientParts()
  model.actions.signOut = async () => {
    throw Error('fixture sign-out failed')
  }
  await assert.rejects(
    Content({ children: 'private' }).props.onSignOut(),
    /sign-out failed/,
  )
  assert.notEqual(Content({ children: 'private' }), null)
  assert.deepEqual(nav, [])
})

test('console SSR and browser navigation labels match across public/internal and encoded prefixes', () => {
  let pathname = '/admin/account'
  const box = ({ children }) => h('div', {}, children)
  const Icon = () => null
  const icons = new Proxy({}, { get: () => Icon })
  const { AdminShell } = load(
    'src/services/admin/_components/admin-shell.tsx',
    {
      'next/navigation': { usePathname: () => pathname },
      '@comwit/ui/icons': icons,
      'lucide-react': icons,
      '@/lib/admin-routes': routes,
      '@/lib/components/foresight-link': {
        ForesightLink: ({ children, ...props }) => h('a', props, children),
      },
      '@/lib/components/ui/button': { Button: box },
      '@/lib/components/ui/sheet': {
        Sheet: box,
        SheetContent: box,
        SheetDescription: box,
        SheetHeader: box,
        SheetTitle: box,
      },
      '@/lib/utils': { cn: (...values) => values.filter(Boolean).join(' ') },
    },
  )
  const props = {
    brand: 'Admin',
    navGroups: [
      {
        label: 'Settings',
        items: [
          { label: 'Home', href: publicRoot, icon: Icon },
          { label: 'Account', href: publicRoot + '/account', icon: Icon },
        ],
      },
    ],
    homeHref: publicRoot,
    onSignOut() {},
  }
  for (const suffix of ['', '/account', '/account/password']) {
    pathname = '/admin' + suffix
    const server = renderToStaticMarkup(h(AdminShell, props, 'private'))
    for (const publicPath of [publicRoot, encodeURI(publicRoot)]) {
      pathname = publicPath + suffix
      assert.equal(
        renderToStaticMarkup(h(AdminShell, props, 'private')),
        server,
      )
    }
    assert.match(server, /aria-current="page"/)
  }
})

test('custom-prefix direct entry, refresh and RSC keep the same login/account rewrite and internal blocking', () => {
  const { NextRequest } = require('next/server')
  const { proxy } = load('src/proxy.ts', {
    '@/lib/admin-routes': routes,
    '@/lib/server-action/protocol': {
      SERVER_FN_BASE_PATH: '/api/internal/server-fn',
      SERVER_FN_HEADER: 'x-comwit-fn',
    },
  })
  for (const suffix of ['', '/login', '/account']) {
    for (const headers of [
      {},
      { RSC: '1' },
      { RSC: '1', 'Next-Router-Prefetch': '1' },
    ]) {
      const response = proxy(
        new NextRequest(
          'https://example.test' + publicRoot + suffix + '?tab=one',
          { headers },
        ),
      )
      const target = new URL(response.headers.get('x-middleware-rewrite'))
      assert.equal(target.pathname, '/admin' + suffix)
      assert.equal(target.search, '?tab=one')
    }
    assert.equal(
      proxy(new NextRequest('https://example.test/admin' + suffix)).status,
      404,
    )
  }
})

const authActionSources = [
  {
    file: 'src/services/admin/state/user/actions/auth.ts',
    checksError: installedAuth,
  },
]
if (!installedAuth)
  authActionSources.push({
    file: '.agents/skills/auth-setup/assets/admin-auth-actions.ts.ref',
    checksError: true,
  })
for (const { file, checksError } of authActionSources)
  test(`logout has one owner and preserves failures: ${file}`, async () => {
    const navigations = []
    const model = {
      isLoading: false,
      me: {
        data: { id: 'fixture-admin' },
        set(value) {
          this.data = value
        },
      },
    }
    let failure = false
    const mocks = {
      '@comwit/state': { action: (factory) => factory({ state: () => model }) },
      '@/lib/admin-routes': routes,
      '@/lib/auth-client/admin': {
        adminAuth: {
          signOut: async () => ({
            error: failure ? { message: 'fixture logout failed' } : null,
          }),
        },
      },
      '../model': { user: {} },
    }
    const { userAuthActions } = load(file, mocks, {
      window: {
        location: {
          set href(value) {
            navigations.push(value)
          },
        },
      },
    })
    await userAuthActions.signOut()
    assert.deepEqual(navigations, [routes.adminRoutes.login])
    assert.equal(model.me.data, null)
    assert.equal(model.isLoading, false)
    if (checksError) {
      model.me.data = { id: 'fixture-admin' }
      navigations.length = 0
      failure = true
      await assert.rejects(userAuthActions.signOut(), /fixture logout failed/)
      assert.equal(model.me.data.id, 'fixture-admin')
      assert.deepEqual(navigations, [])
    }
  })
