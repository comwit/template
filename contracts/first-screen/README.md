# First screen copy

A new project shows `src/services/app/page/first-screen` at `/` until its first request.
This folder holds a static copy of that screen. The Comwit console draws the copy in the
preview frame while the project's preview computer starts, then swaps in the running app.
Because both draw the same pixels, the swap is not visible.

| File | What it is |
| --- | --- |
| `index.html` | The screen as one HTML file: its markup, CSS and font, no script. Its only request is the picture, which lives in Comwit storage under an address that carries its content hash; the file's own Content-Security-Policy forbids everything else. It reflows like the app at any width. |
| `manifest.json` | Template name, the file's hash, the picture address, the sizes that were compared and the source the copy was made from. |

No picture is kept in Git. `pnpm first-screen:check --pictures <folder>` saves the copy drawn
at 1280x800 and 390x844 as PNG when a still image is needed.

## Keeping the copy true

```bash
pnpm first-screen:font       # after changing the text: rebuild the screen's own font
pnpm run build
pnpm first-screen:snapshot   # rewrite this folder from the built app
pnpm first-screen:check      # compare the app and index.html pixel by pixel
```

Both commands need Chrome or Chromium (`CHROME_PATH` overrides the search). They serve the
production build on a free port; without a build they use the dev server already running
in this folder. `--url http://localhost:3000` names a server yourself.

`pnpm first-screen:snapshot` writes nothing unless the new copy and the app are identical
at 1280x800, 390x844, 770x740, 393x790 and 1013x655. `pnpm agents:test` fails when the
first screen, the theme tokens or the root layout changed after the copy was made, and
runs the pixel comparison too when Chrome and one of those servers are at hand.

The first screen stays static so the copy can match it: no state or effects, no motion,
nothing read from the request, the clock or the project. Its font (`font.ts`, the project
font cut down to the characters on the screen) is inlined, so the app and the copy draw
the text from the same bytes and neither waits for a font file. Its picture is the one
file fetched, from the same storage address in both. `pnpm first-screen:font` fetches its
subsetting tool from npm into `node_modules/.cache`; nothing is added to `package.json`.

## When the copy stops applying

Only an untouched project shows this screen. Once the home is replaced, `/` no longer
carries `data-first-screen`, the checks above skip, and the copy describes nothing. This
folder, `scripts/first-screen-snapshot.mjs` and
`.agents/tests/first-screen-snapshot.test.mjs` can then be deleted.
