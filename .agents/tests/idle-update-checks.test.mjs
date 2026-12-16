import assert from 'node:assert/strict'
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import vm from 'node:vm'
import ts from 'typescript'
import { createAppVersion, readAppVersion } from '../../scripts/app-version.mjs'
const transpile = async path => ts.transpileModule(await readFile(new URL(path, import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
const source = await transpile('../../src/lib/service-worker/updates.ts')
const activation = await transpile('../../src/lib/service-worker/activate-update.ts')
const settle = () => new Promise(resolve => setTimeout(resolve, 20))
function mount({ waiting = null, version = 'v1', safe = true, online = true, update = async () => {}, storage = new Map() } = {}) {
  let checks = 0, reloads = 0, reads = 0, notify
  const registration = Object.assign(new EventTarget(), { waiting, installing: null, update: async () => { checks++; await update() } })
  const serviceWorker = Object.assign(new EventTarget(), { controller: {} })
  const window = Object.assign(new EventTarget(), {
    location: { reload: () => reloads++ },
    sessionStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
  })
  const document = Object.assign(new EventTarget(), { visibilityState: 'visible' })
  const navigator = { serviceWorker, onLine: online }
  const context = vm.createContext({ exports: {}, require: () => ({ trackUpdateSafety(fn) { notify = fn; return { safe: () => safe, stop() {} } } }),
    window, document, navigator, MessageChannel, AbortController, setTimeout, clearTimeout,
    process: { env: { NEXT_PUBLIC_COMWIT_APP_VERSION: 'v1' } },
    fetch: async () => { reads++; if (version instanceof Error) throw version; return { ok: true, json: async () => ({ version }) } },
  })
  vm.runInContext(source, context)
  const stop = context.exports.setupServiceWorkerUpdates(registration)
  return { window, document, navigator, registration, serviceWorker, stop, storage,
    safe(value) { safe = value; notify() },
    get checks() { return checks }, get reloads() { return reloads }, get reads() { return reads },
  }
}
function worker(result = 'activating') {
  return Object.assign(new EventTarget(), { state: 'installing', messages: [],
    postMessage(message, ports) { this.messages.push(message); ports[0].postMessage(result) },
  })
}
test('waiting update applies automatically, refresh waits for activation and a different deployed version', async () => {
  const waiting = worker(), app = mount({ waiting, version: 'v2' })
  await settle()
  assert.equal(waiting.messages[0].type, 'COMWIT_AUTO_UPDATE')
  assert.equal(app.reloads, 0)
  app.registration.waiting = null
  app.serviceWorker.dispatchEvent(new Event('controllerchange'))
  await settle()
  app.serviceWorker.dispatchEvent(new Event('controllerchange'))
  await settle()
  assert.equal(app.reloads, 1)
  app.stop()
})
test('same-version first install does not reload; installation completion applies a waiting update', async () => {
  const app = mount(), next = worker()
  await settle()
  app.serviceWorker.dispatchEvent(new Event('controllerchange'))
  app.registration.installing = next
  app.registration.dispatchEvent(new Event('updatefound'))
  app.registration.waiting = next
  next.state = 'installed'
  next.dispatchEvent(new Event('statechange'))
  await settle()
  assert.equal(next.messages.length, 1)
  assert.equal(app.reloads, 0)
  app.stop()
})
test('dirty or busy work defers both activation and refresh until safe', async () => {
  const waiting = worker(), app = mount({ waiting, version: 'v2', safe: false })
  await settle()
  assert.equal(waiting.messages.length, 0)
  app.safe(true)
  await new Promise(r => setTimeout(r, 300))
  assert.equal(waiting.messages.length, 1)
  app.safe(false)
  app.registration.waiting = null
  app.serviceWorker.dispatchEvent(new Event('controllerchange'))
  await settle()
  assert.equal(app.reloads, 0)
  app.safe(true)
  await new Promise(r => setTimeout(r, 300))
  assert.equal(app.reloads, 1)
  app.stop()
})
test('offline or failed checks retain the page; foreground return detects already-active new versions', async () => {
  const app = mount({ version: 'v2', online: false })
  await settle()
  assert.equal(app.reads, 0)
  app.navigator.onLine = true
  app.document.visibilityState = 'hidden'
  app.window.dispatchEvent(new Event('online'))
  await settle()
  assert.equal(app.reads, 0)
  app.document.visibilityState = 'visible'
  app.document.dispatchEvent(new Event('visibilitychange'))
  await settle()
  assert.equal(app.reloads, 1)
  app.stop()
  const failed = mount({ version: new Error('offline'), update: async () => { throw Error('install') } })
  failed.window.dispatchEvent(new Event('focus'))
  await settle()
  assert.equal(failed.reloads, 0)
  failed.stop()
})
test('stale HTML cannot refresh repeatedly for the same target version', async () => {
  const storage = new Map(), first = mount({ version: 'v2', storage })
  await settle()
  assert.equal(first.reloads, 1)
  first.stop()
  const second = mount({ version: 'v2', storage })
  await settle()
  assert.equal(second.reloads, 0)
  second.stop()
})
test('blocked activation has no automatic retry loop; foreground retries and cleanup cancels messages', async () => {
  const waiting = worker('blocked'), app = mount({ waiting })
  await settle()
  assert.equal(waiting.messages.length, 1)
  await settle()
  assert.equal(waiting.messages.length, 1)
  app.window.dispatchEvent(new Event('focus'))
  await settle()
  assert.equal(waiting.messages.length, 2)
  app.registration.waiting = { postMessage() {} }
  app.window.dispatchEvent(new Event('focus'))
  await settle()
  app.stop()
  app.serviceWorker.dispatchEvent(new Event('controllerchange'))
  assert.equal(app.reloads, 0)
})
test('all scoped tabs must approve; dirty, unresponsive and newly opened tabs block activation', async () => {
  const context = vm.createContext({ exports: {}, MessageChannel, setTimeout, clearTimeout })
  vm.runInContext(activation, context)
  let activations = 0
  const client = (id, answer) => ({ id, url: 'https://app.test/', postMessage: (_, ports) => ports[0].postMessage(answer) })
  let clients = [client('a', true), client('b', false)]
  const scope = { registration: { scope: 'https://app.test/' }, clients: { matchAll: async () => clients }, skipWaiting: async () => activations++ }
  assert.equal(await context.exports.activateUpdate(scope, 'a', true), 'blocked')
  clients[1] = client('b', true)
  assert.equal(await context.exports.activateUpdate(scope, 'a', true), 'activating')
  assert.equal(activations, 1)
  clients[1] = { id: 'legacy', url: 'https://app.test/', postMessage() {} }
  assert.equal(await context.exports.activateUpdate(scope, 'a', true), 'blocked')
  clients = [client('a', true)]
  let calls = 0
  scope.clients.matchAll = async () => ++calls === 1 ? clients : [...clients, client('new', true)]
  assert.equal(await context.exports.activateUpdate(scope, 'a', true), 'blocked')
})
test('rebuilds get unique IDs even at the same commit; explicit artifact IDs are shared', async () => {
  assert.notEqual(createAppVersion({ GIT_SHA: 'same' }), createAppVersion({ GIT_SHA: 'same' }))
  assert.equal(createAppVersion({ NEXT_DEPLOYMENT_ID: ' release-42 ', DEPLOYMENT_VERSION: 'other' }), 'release-42')
  assert.equal(createAppVersion({ DEPLOYMENT_VERSION: 'release-42' }), 'release-42')
  const dir = await mkdtemp(join(tmpdir(), 'comwit-version-'))
  try {
    const file = join(dir, 'version.json')
    await writeFile(file, JSON.stringify({ version: createAppVersion({}) }))
    const a = readAppVersion({ development: false, file })
    assert.equal(readAppVersion({ development: false, file }), a)
    assert.equal(readAppVersion({ development: true, file }), 'development')
    await writeFile(file, '{}')
    assert.throws(() => readAppVersion({ development: false, file }), /Missing deployment version/)
  } finally { await rm(dir, { recursive: true, force: true }) }
})
