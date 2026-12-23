// Static copy of the first screen (contracts/first-screen/).
//
//   node scripts/first-screen-snapshot.mjs            write the copy from the running app
//   node scripts/first-screen-snapshot.mjs --check    fail when the copy and the app draw different pixels
//   node scripts/first-screen-snapshot.mjs --font     rebuild the first screen's own font after its text changed
//   ... --pictures <folder>                           also save the copy drawn at 1280x800 and 390x844 as PNG
//
// Pass --url http://localhost:3000 to name the server; without it the script takes the
// first source in SERVE below that is at hand. Writing and checking need Chrome or Chromium
// (CHROME_PATH overrides the search). --font downloads SUBSETTER from npm into
// node_modules/.cache; nothing is added to package.json.
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const root = join(dirname(fileURLToPath(import.meta.url)), '..')
export const snapshotDir = join(root, 'contracts/first-screen')

// ---- what differs between the templates ----

/** The file that puts the first screen on `/`. Once it stops importing it, the copy no longer applies. */
export const SHOWN_BY = 'src/app/(app)/layout.tsx'

/** Whether connecting a database ends the first screen (templates whose pages all read one). */
const ENDS_WITH_DATABASE = true

/**
 * Where the app comes from when no --url is given, in order: 'build' serves the production
 * build, 'running-dev' uses the dev server already running in this folder, 'dev' starts one.
 */
// The first screen is shown in development only here, so a production build cannot draw it.
const SERVE = ['running-dev', 'dev']

/** Source that decides how the first screen is drawn. A change here asks for a new copy. */
const INPUT_PATHS = [
  'src/app/layout.tsx',
  'src/app/(app)/layout.tsx',
  'src/app/globals.css',
  'src/app/comwit-tokens.css',
  'src/services/app/page/first-screen',
  'src/services/app/page/layout',
  'src/lib/layout',
]
const INPUT_PACKAGES = ['next', 'react', 'react-dom', 'tailwindcss', '@tailwindcss/postcss', 'tw-animate-css', '@comwit/ui']

// ---- the same in every template ----

/**
 * The first screen draws with its own font: the project's font cut down to the characters
 * on the screen and inlined in the page. The app and the copy then use the same bytes, so
 * neither waits for a font file and both draw the same glyphs on every computer.
 */
const SUBSETTER = 'subset-font@2.10.0'
const SCREEN = 'src/services/app/page/first-screen/index.tsx'
const FONT_SOURCE = 'src/app/fonts/PretendardVariable.woff2'
export const FONT_MODULE = 'src/services/app/page/first-screen/font.ts'

/** The characters the first screen draws: the Korean text in its source, and the punctuation that goes with it. */
export function screenCharacters() {
  const characters = new Set(' .,!?')
  for (const character of readFileSync(join(root, SCREEN), 'utf8')) if (character > '\u007f') characters.add(character)
  return [...characters].sort().join('')
}

/** The characters the inlined font holds, as recorded next to it. */
export function fontCharacters() {
  const file = join(root, FONT_MODULE)
  if (!existsSync(file)) return ''
  return JSON.parse(readFileSync(file, 'utf8').match(/export const fontCharacters = (".*")/)?.[1] ?? '""')
}

/**
 * Sizes compared pixel by pixel: a desktop, a phone, the console's desktop and phone frames
 * and one odd size. `--pictures <folder>` also saves the first two as PNG.
 */
const SIZES = [
  { name: '1280.png', width: 1280, height: 800 },
  { name: '390.png', width: 390, height: 844 },
  { width: 770, height: 740 },
  { width: 393, height: 790 },
  { width: 1013, height: 655 },
]

/** The one place a picture on the first screen may come from: Comwit storage, whose addresses carry a content hash. */
export const PICTURE_HOST = 'https://119da75282484c0e96fa5e6ce1181767.storage.comwit.link'
/** What the copy may do: no script, and no request except a picture from PICTURE_HOST. */
export const COPY_POLICY = `default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data: ${PICTURE_HOST}`
/** The copy has to open at once, so it stays small. */
export const MAX_HTML_BYTES = 320 * 1024

const sha256 = (data) => createHash('sha256').update(data).digest('hex')

function walk(path) {
  const full = join(root, path)
  if (!existsSync(full)) return []
  if (statSync(full).isFile()) return [path]
  return readdirSync(full).flatMap((name) => walk(`${path}/${name}`))
}

function hasDatabase() {
  if (process.env.DATABASE_URL?.trim()) return true
  const env = join(root, '.env')
  return existsSync(env) && /^DATABASE_URL=\s*\S/m.test(readFileSync(env, 'utf8'))
}

export function firstScreenIsShown() {
  const file = join(root, SHOWN_BY)
  if (!existsSync(file) || !/page\/first-screen['"]/.test(readFileSync(file, 'utf8'))) return false
  return !(ENDS_WITH_DATABASE && hasDatabase())
}

export function readInputs() {
  const inputs = {}
  for (const path of INPUT_PATHS.flatMap(walk).sort()) inputs[path] = sha256(readFileSync(join(root, path)))
  const { dependencies = {}, devDependencies = {} } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  for (const name of INPUT_PACKAGES) inputs[`package:${name}`] = dependencies[name] ?? devDependencies[name] ?? null
  return inputs
}

export function findChrome() {
  const candidates = [process.env.CHROME_PATH]
  const cache = join(homedir(), 'Library/Caches/ms-playwright')
  const linuxCache = join(homedir(), '.cache/ms-playwright')
  for (const dir of [cache, linuxCache]) {
    if (!existsSync(dir)) continue
    for (const build of readdirSync(dir).filter((name) => name.startsWith('chromium_headless_shell-')).sort().reverse()) {
      for (const platform of readdirSync(join(dir, build))) {
        candidates.push(join(dir, build, platform, 'chrome-headless-shell'))
        candidates.push(join(dir, build, platform, 'headless_shell'))
      }
    }
  }
  candidates.push(
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  )
  return candidates.find((path) => path && existsSync(path)) ?? null
}

// ---- Chrome over the DevTools protocol (Node's own WebSocket) ----

async function launchChrome() {
  const executable = findChrome()
  if (!executable) throw new Error('Chrome was not found. Set CHROME_PATH to a Chrome or Chromium binary.')
  const profile = mkdtempSync(join(tmpdir(), 'first-screen-chrome-'))
  const child = spawn(
    executable,
    ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', '--force-color-profile=srgb', 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  )
  const endpoint = await new Promise((resolve, reject) => {
    let log = ''
    child.stderr.on('data', (chunk) => {
      log += chunk
      const found = log.match(/DevTools listening on (ws:\/\/\S+)/)
      if (found) resolve(found[1])
    })
    child.on('exit', (code) => reject(new Error(`Chrome exited (${code}) before it was ready.\n${log}`)))
    setTimeout(() => reject(new Error(`Chrome did not start within 30 seconds.\n${log}`)), 30_000)
  })
  const socket = new WebSocket(endpoint)
  await new Promise((resolve, reject) => {
    socket.onopen = resolve
    socket.onerror = () => reject(new Error('Could not connect to Chrome.'))
  })
  let lastId = 0
  const pending = new Map()
  const listeners = new Set()
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data)
    const waiting = message.id && pending.get(message.id)
    if (waiting) {
      pending.delete(message.id)
      if (message.error) waiting.reject(new Error(message.error.message))
      else waiting.resolve(message.result)
    } else for (const listener of listeners) listener(message)
  }
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++lastId
      pending.set(id, { resolve, reject })
      socket.send(JSON.stringify({ id, method, params, sessionId }))
    })

  async function openPage() {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
    const call = (method, params) => send(method, params, sessionId)
    await call('Page.enable')
    await call('Runtime.enable')
    const once = (name, timeout) =>
      new Promise((resolve, reject) => {
        const expired = setTimeout(() => {
          listeners.delete(listener)
          reject(new Error(`Timed out waiting for ${name}.`))
        }, timeout)
        const listener = (message) => {
          if (message.sessionId !== sessionId || message.method !== name) return
          listeners.delete(listener)
          clearTimeout(expired)
          resolve(message.params)
        }
        listeners.add(listener)
      })
    const evaluate = async (expression) => {
      const { result, exceptionDetails } = await call('Runtime.evaluate', { expression: expression.replaceAll('PICTURE_HOST', PICTURE_HOST), awaitPromise: true, returnByValue: true })
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
      return result.value
    }
    return {
      call,
      evaluate,
      async open(url, { width, height }) {
        await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
        const loaded = once('Page.loadEventFired', 90_000)
        await call('Page.navigate', { url })
        await loaded
        // Fonts and pictures in, two frames painted, then a pause for anything that draws after hydration.
        await evaluate('Promise.all([document.fonts.ready, ...[...document.images].map((image) => image.decode().catch(() => {}))]).then(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))))')
        await new Promise((done) => setTimeout(done, 400))
      },
      async screenshot() {
        const { data } = await call('Page.captureScreenshot', { format: 'png' })
        return Buffer.from(data, 'base64')
      },
      close: () => send('Target.closeTarget', { targetId }),
    }
  }

  return {
    openPage,
    version: async () => (await send('Browser.getVersion')).product,
    async close() {
      if (child.exitCode === null) {
        const exited = new Promise((done) => child.once('exit', done))
        // Chrome may close the socket without answering, so the reply is not awaited.
        send('Browser.close').catch(() => {})
        const forced = setTimeout(() => child.kill('SIGKILL'), 5_000)
        await exited
        clearTimeout(forced)
      }
      // Chrome can still be flushing its profile for a moment after it exits.
      rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
    },
  }
}

// ---- the app ----

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.on('error', reject)
    server.listen(0, () => {
      const { port } = server.address()
      server.close(() => resolve(port))
    })
  })
}

function runNext(args) {
  const child = spawn(process.execPath, [join(root, 'node_modules/next/dist/bin/next'), ...args], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: process.env,
  })
  const output = { text: '' }
  child.stdout.on('data', (chunk) => (output.text += chunk))
  child.stderr.on('data', (chunk) => (output.text += chunk))
  return { child, output }
}

async function untilAnswering(origin, child, output, name) {
  const deadline = Date.now() + 90_000
  for (;;) {
    if (child.exitCode !== null) throw new Error(`${name} exited (${child.exitCode}).\n${output.text}`)
    if (await fetch(origin, { redirect: 'manual' }).catch(() => null)) return
    if (Date.now() > deadline) {
      child.kill()
      throw new Error(`${name} did not answer within 90 seconds.\n${output.text}`)
    }
    await new Promise((done) => setTimeout(done, 300))
  }
}

/** The dev server already running in this folder, read from the lock Next keeps while it runs. */
export function runningDevServer() {
  try {
    const { pid, appUrl } = JSON.parse(readFileSync(join(root, '.next/dev/lock'), 'utf8'))
    process.kill(pid, 0)
    return appUrl
  } catch {
    return null
  }
}

const sources = {
  build: {
    ready: () => existsSync(join(root, '.next/BUILD_ID')),
    async start() {
      const port = await freePort()
      const { child, output } = runNext(['start', '-p', String(port)])
      const origin = `http://localhost:${port}`
      await untilAnswering(origin, child, output, 'next start')
      return { origin, stop: () => child.kill() }
    },
  },
  'running-dev': {
    ready: () => runningDevServer() !== null,
    start: async () => ({ origin: runningDevServer(), stop() {} }),
  },
  dev: {
    ready: () => runningDevServer() === null,
    async start() {
      const port = await freePort()
      const { child, output } = runNext(['dev', '--turbopack', '-p', String(port)])
      const origin = `http://localhost:${port}`
      await untilAnswering(origin, child, output, 'next dev')
      return { origin, stop: () => child.kill() }
    },
  },
}

/** Whether a server is at hand without --url. */
export const canServe = () => Boolean(process.env.FIRST_SCREEN_URL) || SERVE.some((name) => sources[name].ready())

async function serveApp(url) {
  if (url) return { origin: url.replace(/\/$/, ''), stop() {} }
  const name = SERVE.find((candidate) => sources[candidate].ready())
  if (!name) throw new Error(`No server to draw the first screen from (tried: ${SERVE.join(', ')}). Pass --url for a server that is already running.`)
  return sources[name].start()
}

// ---- building the copy ----

/** Runs in the page: the drawn document without scripts, links and streaming leftovers, plus its stylesheets. */
const READ_PAGE = `(() => {
  const marker = document.querySelector('[data-first-screen]')
  if (!marker) return null
  const styles = [...document.querySelectorAll('link[rel="stylesheet"], style')].map((node) =>
    node.tagName === 'LINK' ? { href: node.href } : { text: node.textContent })
  const copy = document.documentElement.cloneNode(true)
  for (const node of copy.querySelectorAll('script, link, style, template, noscript, base, nextjs-portal, next-route-announcer, [data-react-grab], div[hidden][id^="S:"]')) node.remove()
  const comments = []
  const walker = document.createTreeWalker(copy, NodeFilter.SHOW_COMMENT)
  while (walker.nextNode()) comments.push(walker.currentNode)
  for (const comment of comments) comment.remove()
  const body = copy.querySelector('body')
  const drawn = marker.cloneNode(true)
  for (const node of drawn.querySelectorAll('style, script')) node.remove()
  const attributes = (node) => [...node.attributes].map((a) => ' ' + a.name + '="' + a.value.replaceAll('&', '&amp;').replaceAll('"', '&quot;') + '"').join('')
  return {
    htmlAttributes: attributes(copy),
    bodyAttributes: attributes(body),
    body: body.innerHTML,
    viewport: document.querySelector('meta[name="viewport"]')?.content ?? 'width=device-width, initial-scale=1',
    title: document.title,
    styles,
    // A picture comes from Comwit storage (or rides along as data); nothing else is fetched.
    fetched: [...copy.querySelectorAll('img, source, picture, video, audio, iframe, object, embed, canvas')]
      .filter((node) => {
        const address = node.getAttribute('src') ?? ''
        return !(node.tagName === 'IMG' && (address.startsWith('data:') || address.startsWith('PICTURE_HOST/')) && !node.hasAttribute('srcset'))
      }).length,
    usedFonts: [...document.fonts].filter((face) => face.status === 'loaded').map((face) => ({
      family: face.family.replace(/^["']|["']$/g, ''), weight: face.weight, style: face.style, unicodeRange: face.unicodeRange })),
    fontFamily: getComputedStyle(marker).fontFamily,
    text: [...new Set(drawn.textContent)].sort().join(''),
  }
})()`

const compact = (value) => value.replace(/\s+/g, '').toLowerCase()

async function loadSubsetter() {
  const [name, version] = [SUBSETTER.slice(0, SUBSETTER.lastIndexOf('@')), SUBSETTER.slice(SUBSETTER.lastIndexOf('@') + 1)]
  const home = join(root, 'node_modules/.cache/first-screen-snapshot')
  const installed = join(home, 'node_modules', name, 'package.json')
  if (!existsSync(installed) || JSON.parse(readFileSync(installed, 'utf8')).version !== version) {
    mkdirSync(home, { recursive: true })
    const result = spawnSync('npm', ['install', '--no-audit', '--no-fund', '--no-package-lock', '--prefix', home, SUBSETTER], { encoding: 'utf8' })
    if (result.status !== 0) throw new Error(`Could not install ${SUBSETTER}.\n${result.stderr}`)
  }
  return createRequire(installed)(name)
}

async function writeFont() {
  const characters = screenCharacters()
  const subset = await (await loadSubsetter())(readFileSync(join(root, FONT_SOURCE)), characters, { targetFormat: 'woff2' })
  writeFileSync(
    join(root, FONT_MODULE),
    [
      `/** ${FONT_SOURCE} cut down to the characters of the first screen. Rebuild with \`pnpm first-screen:font\`. */`,
      `export const fontCharacters = ${JSON.stringify(characters)}`,
      '',
      'export const font =',
      `  'data:font/woff2;base64,${Buffer.from(subset).toString('base64')}'`,
      '',
    ].join('\n'),
  )
  console.log(`Wrote ${FONT_MODULE} (${characters.length} characters, ${subset.length} bytes).`)
}

/** One stylesheet with only the font faces this screen drew with. Those must already be inlined (see SUBSETTER). */
function withUsedFonts(css, page) {
  return css.replace(/@font-face\s*\{[^}]*\}/g, (block) => {
    const family = block.match(/font-family:\s*["']?([^;"'}]+)["']?/)?.[1]?.trim()
    const range = block.match(/unicode-range:\s*([^;}]+)/)?.[1] ?? 'U+0-10FFFF'
    if (!page.usedFonts.some((face) => face.family === family && compact(face.unicodeRange) === compact(range))) return ''
    if (/url\(\s*["']?(?!["']?data:)/.test(block)) {
      throw new Error(`The first screen draws with the font file of "${family}". Keep its text in the font inlined by ${FONT_MODULE} (run \`pnpm first-screen:font\` after changing the text).`)
    }
    return block
  })
}

async function inlineStyles(page) {
  let css = ''
  for (const style of page.styles) {
    if (style.text !== undefined) css += withUsedFonts(style.text, page)
    else {
      const response = await fetch(style.href)
      if (!response.ok) throw new Error(`Could not read ${style.href} (${response.status}).`)
      css += withUsedFonts(await response.text(), page)
    }
    css += '\n'
  }
  // Comments and indentation only add weight (a dev server sends its CSS unminified).
  css = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, ' ')
  // Anything else a rule points at would be a request. The first screen uses none, and the pixel comparison below proves it.
  css = css.replace(/url\(\s*["']?(?!["']?data:)[^)]*\)/g, 'url("data:,")').replace(/@import[^;]+;/g, '')
  return css.trim()
}

function buildHtml(page, css, template) {
  const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
  return [
    '<!doctype html>',
    `<html${page.htmlAttributes}>`,
    '<head>',
    '<meta charset="utf-8">',
    // The file itself forbids scripts and every request but its picture, whatever it is embedded in.
    `<meta http-equiv="Content-Security-Policy" content="${COPY_POLICY}">`,
    `<meta name="viewport" content="${escape(page.viewport)}">`,
    `<meta name="comwit-first-screen" content="${escape(template)}">`,
    `<title>${escape(page.title)}</title>`,
    `<style>${css.replaceAll('</style', '<\\/style')}</style>`,
    '</head>',
    `<body${page.bodyAttributes}>${page.body}</body>`,
    '</html>',
    '',
  ].join('\n')
}

/** Runs in a blank page: counts the pixels that differ between two PNGs. */
const COMPARE = `async (a, b) => {
  const read = async (base64) => {
    const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + base64)).blob())
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
    const context = canvas.getContext('2d')
    context.drawImage(bitmap, 0, 0)
    return context.getImageData(0, 0, bitmap.width, bitmap.height)
  }
  const [one, two] = [await read(a), await read(b)]
  if (one.width !== two.width || one.height !== two.height) return { sameSize: false, differing: one.width * one.height, total: one.width * one.height, largest: 255 }
  let differing = 0
  let largest = 0
  for (let i = 0; i < one.data.length; i += 4) {
    const delta = Math.max(Math.abs(one.data[i] - two.data[i]), Math.abs(one.data[i + 1] - two.data[i + 1]), Math.abs(one.data[i + 2] - two.data[i + 2]), Math.abs(one.data[i + 3] - two.data[i + 3]))
    if (delta > 0) differing++
    if (delta > largest) largest = delta
  }
  return { sameSize: true, differing, total: one.width * one.height, largest }
}`

// ---- main ----

async function run() {
  const args = process.argv.slice(2)
  if (args.includes('--font')) return writeFont()
  const check = args.includes('--check')
  const url = args.includes('--url') ? args[args.indexOf('--url') + 1] : process.env.FIRST_SCREEN_URL
  const manifestPath = join(snapshotDir, 'manifest.json')
  const previous = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : null
  const template = args.includes('--template') ? args[args.indexOf('--template') + 1] : previous?.template
  if (!template) throw new Error('Name the template once with --template base|shop|course.')
  if (check && !previous) throw new Error('contracts/first-screen/manifest.json is missing. Run `pnpm first-screen:snapshot`.')

  const app = await serveApp(url)
  const chrome = await launchChrome()
  const work = mkdtempSync(join(tmpdir(), 'first-screen-'))
  try {
    const live = await chrome.openPage()
    const copy = await chrome.openPage()
    const judge = await chrome.openPage()

    await live.open(`${app.origin}/`, SIZES[0])
    const page = await live.evaluate(READ_PAGE)
    if (!page) {
      console.log(`${app.origin}/ no longer shows the first screen, so the copy in contracts/first-screen does not apply to it.`)
      if (!check) process.exitCode = 1
      return
    }

    const missing = [...page.text].filter((character) => character > ' ' && !fontCharacters().includes(character))
    if (missing.length > 0) {
      throw new Error(`The first screen shows characters its font does not hold (${missing.join('')}). Run \`pnpm first-screen:font\`, then \`pnpm first-screen:snapshot\`.`)
    }

    let html
    if (check) html = readFileSync(join(snapshotDir, 'index.html'), 'utf8')
    else {
      if (page.fetched > 0) throw new Error(`The first screen fetches an image, video or frame from somewhere other than ${PICTURE_HOST}. Put the picture in Comwit storage and use its address.`)
      html = buildHtml(page, await inlineStyles(page), template)
      const bytes = Buffer.byteLength(html)
      if (bytes > MAX_HTML_BYTES) {
        throw new Error(`The copy would be ${bytes} bytes (limit ${MAX_HTML_BYTES}). Keep the first screen to a few lines of text, CSS and one small picture.`)
      }
    }
    const copyFile = join(work, 'index.html')
    writeFileSync(copyFile, html)

    const results = []
    const pictures = {}
    for (const size of SIZES) {
      await live.open(`${app.origin}/`, size)
      await copy.open(pathToFileURL(copyFile).href, size)
      const [fromApp, fromCopy] = [await live.screenshot(), await copy.screenshot()]
      const result = await judge.evaluate(`(${COMPARE})(${JSON.stringify(fromApp.toString('base64'))}, ${JSON.stringify(fromCopy.toString('base64'))})`)
      results.push({ ...size, ...result })
      if (size.name) pictures[size.name] = fromCopy
    }

    console.log(`first screen (${template}) — app ${app.origin}/ against ${check ? 'contracts/first-screen/index.html' : 'the new copy'}`)
    for (const result of results) {
      console.log(`  ${String(result.width).padStart(4)}x${String(result.height).padEnd(4)} ${result.differing} of ${result.total} pixels differ (largest channel difference ${result.largest})`)
    }
    const drift = results.filter((result) => result.differing > 0)
    if (drift.length > 0) {
      console.error(check
        ? 'The copy has drifted from the first screen. Run `pnpm first-screen:snapshot` and commit contracts/first-screen.'
        : 'The copy does not draw the same pixels as the app, so nothing was written. The first screen must be static: no client-only drawing, motion or request-time content.')
      process.exitCode = 1
      return
    }
    if (args.includes('--pictures')) {
      const folder = args[args.indexOf('--pictures') + 1]
      mkdirSync(folder, { recursive: true })
      for (const [name, picture] of Object.entries(pictures)) writeFileSync(join(folder, name), picture)
      console.log(`Saved ${Object.keys(pictures).join(', ')} to ${folder}.`)
    }
    if (check) {
      console.log('The copy matches.')
      return
    }

    mkdirSync(snapshotDir, { recursive: true })
    writeFileSync(join(snapshotDir, 'index.html'), html)
    const manifest = {
      template,
      route: '/',
      shownBy: SHOWN_BY,
      files: { 'index.html': { bytes: Buffer.byteLength(html), sha256: sha256(html) } },
      fonts: page.usedFonts.map((face) => `${face.family} ${face.weight}`),
      pictures: [...html.matchAll(/<img\b[^>]*\ssrc="(https:[^"]+)"/g)].map((match) => match[1]),
      compared: results.map(({ width, height, differing, total }) => ({ width, height, differing, total })),
      drawnWith: await chrome.version(),
      inputs: readInputs(),
    }
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n')
    console.log(`Wrote ${relative(root, snapshotDir)}/ (index.html ${manifest.files['index.html'].bytes} bytes).`)
  } finally {
    await chrome.close()
    app.stop()
    rmSync(work, { recursive: true, force: true })
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  // Exit explicitly: a server or browser that is slow to go must not keep the command open.
  run().then(
    () => process.exit(process.exitCode ?? 0),
    (error) => {
      console.error(error.message)
      process.exit(1)
    },
  )
}
