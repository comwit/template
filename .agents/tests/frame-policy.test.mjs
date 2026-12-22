import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { COMWIT_CONSOLE_ORIGIN, frameHeaderRules } from '../../scripts/frame-policy.mjs'

const nextConfig = await readFile(new URL('../../next.config.ts', import.meta.url), 'utf8')
const header = (rule, key) => rule.headers.find((item) => item.key === key)?.value
const rules = frameHeaderRules({ development: false, selfOnlyPaths: ['/관리자', '/login'] })
const [siteWide, ...selfOnly] = rules

test('next dev sends no frame rule, so preview hosts can embed it', () => {
  assert.deepEqual(frameHeaderRules({ development: true, selfOnlyPaths: ['/login'] }), [])
})

test('a deployed page may be framed by the site itself and the Comwit console only', () => {
  assert.equal(COMWIT_CONSOLE_ORIGIN, 'https://comwit.io')
  assert.equal(siteWide.source, '/:path*')
  assert.equal(header(siteWide, 'Content-Security-Policy'), "frame-ancestors 'self' https://comwit.io")
  // SAMEORIGIN has no allow-list and would refuse the console wherever it is read on its own.
  assert.equal(header(siteWide, 'X-Frame-Options'), undefined)
  const policies = new Set(["frame-ancestors 'self'", "frame-ancestors 'self' https://comwit.io"])
  for (const rule of rules) assert.ok(policies.has(header(rule, 'Content-Security-Policy')), rule.source)
})

test('self-only paths follow the site-wide rule and refuse every other origin', () => {
  assert.deepEqual(
    selfOnly.map((rule) => rule.source),
    ['/관리자/:path*', '/%EA%B4%80%EB%A6%AC%EC%9E%90/:path*', '/login/:path*'],
  )
  for (const rule of selfOnly) {
    assert.equal(header(rule, 'Content-Security-Policy'), "frame-ancestors 'self'")
    assert.equal(header(rule, 'X-Frame-Options'), 'SAMEORIGIN')
  }
})

test('next.config.ts keeps admin, sign-in, payment and account pages self-only', () => {
  const list = /const SELF_ONLY_FRAME_PATHS = \[([^\]]*)\]/.exec(nextConfig)?.[1] ?? ''
  for (const path of ['ADMIN_BASE_PATH', '"/login"', '"/signup"', '"/checkout"', '"/account"']) {
    assert.ok(list.includes(path), `${path} is self-only`)
  }
  assert.match(nextConfig, /frameHeaderRules\(\{\s*development: process\.env\.NODE_ENV === "development",\s*selfOnlyPaths: SELF_ONLY_FRAME_PATHS,\s*\}\)/)
  assert.match(nextConfig, /\.\.\.frameProtectionHeaders,/)
})
