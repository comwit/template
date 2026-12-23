# First screen copy

A new project has no database yet. Until one is connected, `src/app/(app)/layout.tsx`
shows `src/services/app/page/first-screen` on every customer route of the dev server.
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
pnpm first-screen:snapshot   # rewrite this folder from the dev server
pnpm first-screen:check      # compare the app and index.html pixel by pixel
```

Both commands need Chrome or Chromium (`CHROME_PATH` overrides the search). They use the
dev server already running in this folder, or start one on a free port, and it has to run
without `DATABASE_URL`. `--url http://localhost:3000` names a server yourself. A production
build cannot draw this screen: without a database it fails as before.

`pnpm first-screen:snapshot` writes nothing unless the new copy and the app are identical
at 1280x800, 390x844, 770x740, 393x790 and 1013x655. `pnpm agents:test` fails when the
first screen, the theme tokens or the root layout changed after the copy was made, and
runs the pixel comparison too when Chrome is present.

The first screen stays static so the copy can match it: no state or effects, no motion,
nothing read from the request, the clock or the project. Its font (`font.ts`, the project
font cut down to the characters on the screen) is inlined, so the app and the copy draw
the text from the same bytes and neither waits for a font file. Its picture is the one
file fetched, from the same storage address in both. `pnpm first-screen:font` fetches its
subsetting tool from npm into `node_modules/.cache`; nothing is added to `package.json`.

## When the copy stops applying

Only a project without a database shows this screen. Once one is connected, `/` renders
the real home and no longer carries `data-first-screen`; the checks above skip and the
copy describes nothing.
