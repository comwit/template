import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import vm from 'node:vm'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'
const require = createRequire(import.meta.url)
const root = new URL('../../', import.meta.url)
const h = React.createElement
const Page = () => h('form', { 'data-login': true }, 'Login')
const Console = ({ children }) => h('aside', { 'data-console': true }, children)
const routes = {
  adminRoutes: {
    login: '/custom-admin/login',
    account: '/custom-admin/account',
  },
}
function load(file, mocks) {
  const output = ts.transpileModule(readFileSync(new URL(file, root), 'utf8'), {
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
        throw Error(`Unexpected preview dependency: ${id}`)
      return require(id)
    },
  }
  vm.runInNewContext(output, context, { filename: file })
  return context.exports
}
const base = existsSync(
  new URL('.storybook/stories/admin/login.stories.tsx', root),
)
const preview = base
  ? load('.storybook/stories/shell.tsx', {
      '../../src/services/app/page/layout/client': { AppLayoutClient: Console },
      '../../src/services/admin/page/layout/client': {
        AdminLayoutClient: Console,
      },
      '../mocks/session': {
        initialUserForPage: (_, path) =>
          path === routes.adminRoutes.login ? null : { id: 'fixture-admin' },
      },
    })
  : load('src/stories/admin/preview.tsx', {
      '@/services/admin/page/layout/content': { AdminLayoutContent: Console },
    })
const meta = base
  ? load('.storybook/stories/admin/login.stories.tsx', {
      '../../../src/services/admin/page/login': { default: Page },
      '../../../src/lib/admin-routes': routes,
      'storybook/test': {},
    }).default
  : load('src/stories/admin/login.stories.tsx', {
      '@/services/admin/page/login': { default: Page },
      '@/lib/admin-routes': routes,
      './preview': preview,
      '../mocks/auth-client': {},
      'storybook/test': {},
    }).default

test('the actual login story renders its form without a protected shell', () => {
  const context = {
    id: 'admin-login--default',
    title: meta.title,
    parameters: meta.parameters,
  }
  let story = () => h(meta.component)
  for (const decorator of meta.decorators ?? []) {
    const inner = story
    story = () => decorator(inner, context)
  }
  const tree = base ? preview.withPageShell(story, context) : h(story)
  assert.equal(
    renderToStaticMarkup(tree),
    '<form data-login="true">Login</form>',
  )
})
test('protected preview pages retain their real console wrapper', () => {
  const context = {
    id: 'admin-account--default',
    title: '어드민/내 계정',
    parameters: {
      nextjs: { navigation: { pathname: routes.adminRoutes.account } },
    },
  }
  const tree = base
    ? preview.withPageShell(Page, context)
    : preview.adminPageDecorators[0](Page, context)
  assert.match(renderToStaticMarkup(tree), /data-console/)
})
