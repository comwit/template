'use client'

import { font } from './font'

// The picture lives in Comwit storage under an address that never changes its content.
const ART =
  'https://119da75282484c0e96fa5e6ce1181767.storage.comwit.link/site/a5e90ebad4790009/landing/art/kind-company.webp'

// The screen's own font, inlined: only the characters below, so nothing is fetched or swapped in.
const FONT_FACE = `@font-face{font-family:"First Screen";src:url(${font}) format("woff2");font-weight:45 920;font-display:block}`

/**
 * First screen of a new project, shown until the first request.
 * The first real request replaces src/app/(app)/page.tsx with the actual home.
 *
 * Keep it static: no state, effects or motion, nothing read from the request, the clock
 * or the project. The font is inlined (font.ts); the picture is the only file fetched.
 * contracts/first-screen/ holds a copy of this screen that the Comwit console draws while
 * the preview computer starts, and the two must stay identical. After changing the text
 * run `pnpm first-screen:font`; after any change here, to the theme tokens or to the root
 * layout run `pnpm first-screen:snapshot` (see contracts/first-screen/README.md).
 */
export default function FirstScreen() {
  return (
    <main
      data-first-screen=""
      className="flex min-h-dvh flex-col items-center overflow-x-clip bg-background px-6 pt-[11svh] pb-28 text-center"
      style={{ fontFamily: '"First Screen", system-ui, sans-serif' }}
    >
      <style>{FONT_FACE}</style>
      <h1 className="break-keep text-[40px] leading-[1.14] font-extrabold tracking-[-0.035em] text-foreground sm:text-[56px] lg:text-[72px]">
        <span className="block">말하는 대로</span>
        <span className="block text-primary-strong">만들어져요.</span>
      </h1>
      <p className="mt-5 break-keep text-[16px] leading-[1.65] text-soft-foreground sm:mt-6 sm:text-[18px]">
        <span className="block sm:inline">새 프로젝트예요. </span>
        <span className="block sm:inline">채팅에 만들고 싶은 것을 말해 주세요.</span>
      </p>
      <div className="relative mt-[4svh] flex items-center justify-center">
        <div
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 h-[120%] w-[190%] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--primary)_13%,transparent),transparent)]"
        />
        <img
          src={ART}
          alt=""
          width={1024}
          height={1024}
          className="relative h-[min(340px,40svh)] w-auto"
        />
      </div>
    </main>
  )
}
