'use client'

import { useEffect, useState } from 'react'
import type { IconDefinition } from '@comwit/ui/icons'
import { AnimatedIcon } from '@comwit/ui/icons/animated'
import { Badge } from '@/lib/components/ui/badge'

/**
 * First screen of a new project, shown until the first request.
 * The first real request replaces src/app/(app)/page.tsx with the actual home;
 * this folder can then be deleted.
 */

/** What the project ships with, as named in package.json. Delete the <Specs /> line below to drop the row. */
const SPECS = ['Next.js 16', 'React 19', 'Tailwind CSS 4', 'Comwit UI', 'Comwit State']

/** One figure of the Comwit mark on the 24-unit icon grid, hinged at its feet. */
function figure(part: string, x: number): IconDefinition['nodes'][number] {
  return {
    tag: 'g',
    part,
    pivot: [x, 20],
    attrs: { fill: `url(#first-screen-mark-${part})`, stroke: 'none' },
    children: [
      { tag: 'circle', attrs: { cx: x, cy: 7.5, r: 2.8 } },
      {
        tag: 'path',
        attrs: {
          d: `M${x - 5} 20 C${x - 5} 14.5 ${x - 3} 12.5 ${x} 12.5 C${x + 3} 12.5 ${x + 5} 14.5 ${x + 5} 20 Z`,
        },
      },
    ],
  }
}

const NODES = [figure('back', 9), figure('front', 15)]
const SPRING = { duration: 560, bounce: 0.5 }

/** A gesture is the mark's two figures moving in answer to each other; progress 0 is the resting mark. */
function gesture(name: string, motion: IconDefinition['motion']): IconDefinition {
  return { name, category: 'People', tags: [], nodes: NODES, motion }
}

const GESTURES = [
  // Hello: the rear figure hops, the front one answers.
  gesture('ComwitMarkHello', [
    { part: 'back', pose: { y: -2.4, rotate: 4 }, steps: [[0, 1], [160, 0]], spring: SPRING },
    { part: 'front', pose: { y: -2.8, rotate: -4 }, steps: [[180, 1], [350, 0]], spring: SPRING },
  ]),
  // Nudge: the rear figure leans in, the front one sways away and swings back.
  gesture('ComwitMarkNudge', [
    { part: 'back', pose: { x: 0.7, rotate: 8 }, steps: [[0, 1], [220, 0]], spring: SPRING },
    { part: 'front', pose: { x: 0.8, rotate: 7 }, steps: [[130, 1], [330, 0]], spring: SPRING },
  ]),
  // The other way round: the front figure hops first.
  gesture('ComwitMarkAnswer', [
    { part: 'front', pose: { y: -2.4, rotate: -4 }, steps: [[0, 1], [160, 0]], spring: SPRING },
    { part: 'back', pose: { y: -2, rotate: 4 }, steps: [[180, 1], [350, 0]], spring: SPRING },
  ]),
]

/** Quiet time between gestures (ms). */
const BEAT = 4200

export default function FirstScreen() {
  // The mark greets once on arrival, then plays the next gesture every beat.
  // The kit keeps it still for people who prefer reduced motion.
  const [beat, setBeat] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => setBeat((current) => current + 1), BEAT)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 pb-[12svh]">
      <svg aria-hidden="true" width="0" height="0" className="absolute">
        <defs>
          <linearGradient id="first-screen-mark-back" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4C6CC4" />
            <stop offset="100%" stopColor="#2E4A9C" />
          </linearGradient>
          <linearGradient id="first-screen-mark-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7EA3F5" />
            <stop offset="100%" stopColor="#4A6DD8" />
          </linearGradient>
        </defs>
      </svg>
      <AnimatedIcon
        definition={GESTURES[beat % GESTURES.length]}
        animateOn="mount"
        replayKey={beat}
        className="size-[112px] overflow-visible sm:size-[136px]"
      />
      <h1 className="mt-2 text-[32px] leading-none font-bold tracking-[-0.03em] text-foreground sm:text-[40px]">
        Comwit
      </h1>
      <Specs />
    </main>
  )
}

function Specs() {
  return (
    <ul className="mt-8 flex max-w-[340px] flex-wrap justify-center gap-1.5 sm:max-w-none">
      {SPECS.map((spec) => (
        <li key={spec}>
          <Badge variant="outline" className="px-2.5 py-1 font-medium text-muted-foreground">
            {spec}
          </Badge>
        </li>
      ))}
    </ul>
  )
}
