import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  COPY_POLICY,
  MAX_HTML_BYTES,
  PICTURE_HOST,
  SHOWN_BY,
  canServe,
  findChrome,
  firstScreenIsShown,
  fontCharacters,
  readInputs,
  root,
  screenCharacters,
  snapshotDir,
} from '../../scripts/first-screen-snapshot.mjs'

const sha256 = (data) => createHash('sha256').update(data).digest('hex')
const manifest = JSON.parse(readFileSync(join(snapshotDir, 'manifest.json'), 'utf8'))
const html = readFileSync(join(snapshotDir, 'index.html'), 'utf8')
// A project that has replaced its home no longer shows this screen; the copy then describes nothing.
const replaced = !firstScreenIsShown() && `${SHOWN_BY} no longer shows the first screen`

test('the copy of the first screen runs nothing and fetches only its picture', () => {
  assert.ok(Buffer.byteLength(html) <= MAX_HTML_BYTES, 'the copy stays small enough to open at once')
  assert.doesNotMatch(html, /<script|<link|<iframe|<video|<audio|<source|<object|<embed|<base/i)
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i, 'no inline event handlers')
  assert.doesNotMatch(html, /@import/)
  for (const [reference] of html.matchAll(/url\([^)]*\)/g)) assert.match(reference, /^url\(["']?data:/)
  // A picture comes from Comwit storage, whose addresses carry a content hash; nothing else is fetched.
  for (const [image] of html.matchAll(/<img\b[^>]*>/gi)) {
    assert.ok(image.includes(` src="${PICTURE_HOST}/`) || image.includes(' src="data:image/'), image)
    assert.doesNotMatch(image, /srcset/i)
  }
  const elsewhere = html.replaceAll(PICTURE_HOST, '').replaceAll('http://www.w3.org/', '')
  assert.doesNotMatch(elsewhere, /https?:\/\//, 'no other address to fetch')
  // The file itself forbids scripts and every other request wherever it is embedded.
  assert.ok(html.includes(`<meta http-equiv="Content-Security-Policy" content="${COPY_POLICY}">`))
  assert.match(html, /data-first-screen/)
})

test('the manifest describes the copy next to it', () => {
  assert.equal(manifest.route, '/')
  assert.equal(manifest.shownBy, SHOWN_BY)
  assert.equal(manifest.files['index.html'].sha256, sha256(html))
  for (const picture of manifest.pictures) assert.ok(picture.startsWith(`${PICTURE_HOST}/`))
  for (const size of manifest.compared) assert.equal(size.differing, 0)
})

test('the inlined font holds every character of the first screen', { skip: replaced }, () => {
  const held = fontCharacters()
  const missing = [...screenCharacters()].filter((character) => !held.includes(character))
  assert.deepEqual(missing, [], 'Run `pnpm first-screen:font`, then `pnpm first-screen:snapshot`.')
})

test('the copy was made from the source as it is now', { skip: replaced }, () => {
  assert.deepEqual(
    readInputs(),
    manifest.inputs,
    'The first screen, the theme or the root layout changed. Run `pnpm run build && pnpm first-screen:snapshot` and commit contracts/first-screen.',
  )
})

// The real comparison: the app and the copy drawn at the same sizes, pixel by pixel.
// It runs wherever Chrome and a server are at hand (see SERVE in the script), or FIRST_SCREEN_URL names one.
const unavailable =
  replaced ||
  (!findChrome() && 'Chrome was not found (set CHROME_PATH)') ||
  (!canServe() && 'no server to draw from; run `pnpm run build`, or set FIRST_SCREEN_URL to a running server')

test('the copy draws the same pixels as the first screen', { skip: unavailable, timeout: 180_000 }, () => {
  const result = spawnSync(process.execPath, [join(root, 'scripts/first-screen-snapshot.mjs'), '--check'], {
    cwd: root,
    encoding: 'utf8',
  })
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`)
  assert.match(result.stdout, /The copy matches\.|no longer shows the first screen/)
})
