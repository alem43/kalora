import { useEffect, useRef } from 'react'
import type { ReactNode, Ref } from 'react'
import {
  STAGE_QUERY,
  driveWhen,
  easeOut,
  mix,
  range,
  smooth,
} from '#/lib/stage'
import { formatNumber } from '#/lib/nutrients'
import { cn } from '@/lib/utils'
import { Digits } from '../Digits'
import { Cutout, Slate } from './Cutout'
import type { CutoutName } from './cutouts'
import { DAY_GOAL, DAY_LEFT, DAY_TOTALS, ENTRIES } from './data'

const HEADING = 'The burger was dinner. This was the whole day.'
const GOAL_LINE = `of ${formatNumber(DAY_GOAL)} kcal`

const entry = (key: CutoutName) => ENTRIES.find((e) => e.key === key)!
const logLine = (key: CutoutName) => {
  const e = entry(key)
  return `${e.time} · ${e.grams} g · ${formatNumber(e.nutrients.calories)} kcal`
}

/*
 * The pinned stage. Lengths are in --u, 1% of the window's width at most. It
 * stops growing on large screens and shrinks when the window is short. Horizontal places are in window widths.
 *
 * `stop` is where on the track the food stands; `x` is where that food is on
 * screen once the track has moved there. The next stop is far enough that the
 * last food has left the running total clear.
 */
const STATIONS: ReadonlyArray<{
  key: CutoutName
  stop: number
  x: number
  labelX: number
  width: number
}> = [
  { key: 'croissant', stop: 0, x: 0.7, labelX: 0.7, width: 44.5 },
  { key: 'chicken', stop: 0.95, x: 0.42, labelX: 0.42, width: 34.7 },
  { key: 'fries', stop: 0.95, x: 0.7, labelX: 0.74, width: 41 },
  { key: 'avocado', stop: 1.9, x: 0.74, labelX: 0.74, width: 30.5 },
  { key: 'burger', stop: 2.82, x: 0.76, labelX: 0.76, width: 42.4 },
]

/** Scroll progress at which the track reaches each stop. */
const ARRIVALS = [
  [0.02, 0],
  [0.3, 0.95],
  [0.58, 1.9],
  [0.88, 2.82],
] as const

/** Track position, in window widths. It slows down at every stop. */
function trackAt(p: number) {
  for (let i = 1; i < ARRIVALS.length; i++) {
    const [p0, x0] = ARRIVALS[i - 1]
    const [p1, x1] = ARRIVALS[i]
    if (p < p1) {
      const t = range(p, p0, p1)
      return mix(x0, x1, mix(t, smooth(t), 0.75))
    }
  }
  return ARRIVALS[ARRIVALS.length - 1][1]
}

/** When each food is added to the total, as a window of progress. */
const COUNTS: ReadonlyArray<[CutoutName, number, number]> = [
  ['chicken', 0.2, 0.26],
  ['fries', 0.26, 0.32],
  ['avocado', 0.5, 0.57],
  ['burger', 0.79, 0.89],
]

/** Half the slant of the edge between two times of day, in window widths. */
const SLANT = 0.0625

const DIGITS = 5 // "1,779"

/** Cell widths in em, as set by `digit-cell`. */
const CELL = 0.53
const COMMA = 0.2

/** How far left a number of `length` characters moves, past its empty cells. */
const inset = (length: number) => {
  const empty = DIGITS - length
  return `translateX(${empty > 1 ? -(empty - 1) * CELL - COMMA : -empty * CELL}em)`
}

/**
 * Writes the running total into fixed-width cells, touching only what changed.
 * Empty cells keep their place and the row moves by transform, so a longer
 * number never shifts the layout.
 */
function writeTotal(root: HTMLElement, value: number) {
  const number = formatNumber(value)
  const text = number.padStart(DIGITS, ' ')
  root.style.transform = inset(number.length)
  for (let i = 0; i < DIGITS; i++) {
    const cell = root.children[i] as HTMLElement
    if (cell.textContent === text[i]) continue
    cell.textContent = text[i]
  }
}

/** Everything written on the wall. Drawn twice: in ink by day, in paper by night. */
function Wall({
  totalRef,
  labelsRef,
  children,
}: {
  totalRef: Ref<HTMLDivElement>
  labelsRef: Ref<HTMLDivElement>
  children?: ReactNode
}) {
  return (
    <>
      <div className="absolute inset-x-0 top-[calc(var(--mid)-26.1*var(--u))]">
        <div className="container-page">
          <div className="flex items-baseline justify-between gap-8">
            <p className="display text-[calc(3.75*var(--u))] leading-none whitespace-nowrap">
              {HEADING}
            </p>
            <p className="text-base whitespace-nowrap">Example day</p>
          </div>
          <div
            ref={totalRef}
            className="display -ml-[0.03em] pt-[calc(2.6*var(--u))] text-[calc(21.5*var(--u))] leading-none whitespace-nowrap"
            style={{ transform: inset(3) }}
          >
            {[...'  244'].map((char, i) => (
              <span
                key={i}
                className={cn(
                  'digit-cell whitespace-pre',
                  i === 1 && 'w-[0.2em]',
                )}
              >
                {char}
              </span>
            ))}
          </div>
          <div className="relative flex items-baseline gap-[calc(7*var(--u))] text-[calc(1.67*var(--u))] font-medium">
            <p className="text-[max(1rem,1em)] leading-[calc(4*var(--u))]">
              {GOAL_LINE}
            </p>
            {children}
          </div>
        </div>
      </div>
      <div ref={labelsRef} className="absolute inset-0 will-change-transform">
        {STATIONS.map((s) => (
          <div
            key={s.key}
            className="absolute top-[calc(var(--table)+9.4*var(--u))] -translate-x-1/2 text-center whitespace-nowrap"
            style={{ left: `${(s.stop + s.labelX) * 100}%` }}
          >
            <p className="display text-[calc(2.8*var(--u))] leading-none">
              {entry(s.key).name}
            </p>
            <p className="mt-[calc(0.5*var(--u))] text-[max(1rem,calc(1.32*var(--u)))] leading-tight font-medium">
              {logLine(s.key)}
            </p>
          </div>
        ))}
      </div>
    </>
  )
}

/** A time of day: the wall and the table in one light, with a slanted leading edge. */
function Light({
  ref,
  wall,
  table,
  children,
}: {
  ref: Ref<HTMLDivElement>
  wall: string
  table: string
  children?: ReactNode
}) {
  return (
    <div
      ref={ref}
      className={cn(
        'absolute inset-y-0 left-0 w-[112.5%] overflow-hidden will-change-transform [clip-path:polygon(11.11%_0,100%_0,100%_100%,0_100%)]',
        wall,
      )}
      style={{ transform: 'translate3d(100%, 0, 0)' }}
    >
      <div className={cn('absolute inset-x-0 top-(--table) bottom-0', table)} />
      {children}
    </div>
  )
}

function Stage() {
  const root = useRef<HTMLDivElement>(null)
  const foods = useRef<HTMLDivElement>(null)
  const noon = useRef<HTMLDivElement>(null)
  const afternoon = useRef<HTMLDivElement>(null)
  const evening = useRef<HTMLDivElement>(null)
  const eveningInner = useRef<HTMLDivElement>(null)
  const left = useRef<HTMLParagraphElement>(null)
  const dayTotal = useRef<HTMLDivElement>(null)
  const nightTotal = useRef<HTMLDivElement>(null)
  const dayLabels = useRef<HTMLDivElement>(null)
  const nightLabels = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return
    let shown = -1
    return driveWhen(STAGE_QUERY, el, ({ p, top, vw, vh }) => {
      // Before the stage pins, the first food slides in as the page scrolls up.
      const entering = range(top, 0, vh * 0.9)
      const track = trackAt(p) - 0.32 * entering ** 2
      const moved = `translate3d(${-track * vw}px, 0, 0)`
      foods.current!.style.transform = moved
      dayLabels.current!.style.transform = moved
      nightLabels.current!.style.transform = moved

      const edge = (t: number) => mix(1, -2 * SLANT, t) * vw
      const move = (light: HTMLElement, x: number) => {
        light.style.transform = `translate3d(${x}px, 0, 0)`
      }
      move(noon.current!, edge(range(p, 0.05, 0.24)))
      move(afternoon.current!, edge(range(p, 0.32, 0.52)))
      const night = edge(range(p, 0.57, 0.8))
      move(evening.current!, night)
      move(eveningInner.current!, -night)

      let total =
        entry('croissant').nutrients.calories *
        easeOut(range(1 - entering, 0.45, 0.95))
      for (const [key, from, to] of COUNTS)
        total += entry(key).nutrients.calories * range(p, from, to)
      total = Math.round(total)
      if (total !== shown) {
        shown = total
        writeTotal(dayTotal.current!, total)
        writeTotal(nightTotal.current!, total)
      }

      const done = range(p, 0.89, 0.95)
      left.current!.style.opacity = String(done)
      left.current!.style.transform = `translate3d(0, ${(1 - easeOut(done)) * 0.5}em, 0)`
    })
  }, [])

  return (
    <div
      ref={root}
      aria-hidden="true"
      className="hidden h-[340svh] stage:block"
    >
      <div className="sticky top-0 h-svh overflow-hidden bg-paper text-ink [--mid:calc(var(--shell-header-h)+(100svh-var(--shell-header-h))/2)] [--table:calc(var(--mid)+11.25*var(--u))] [--u:min(0.9vw,calc((100svh-var(--shell-header-h))/64),0.875rem)]">
        <div className="absolute inset-x-0 top-(--table) bottom-0 bg-paper-deep" />
        <Light ref={noon} wall="bg-noon" table="bg-noon-deep" />
        <Light ref={afternoon} wall="bg-leaf" table="bg-leaf-deep" />
        <Wall totalRef={dayTotal} labelsRef={dayLabels} />
        <Light ref={evening} wall="bg-evening" table="bg-leaf-ink">
          <div
            ref={eveningInner}
            className="absolute inset-y-0 left-0 w-[88.889%] text-paper will-change-transform"
          >
            <Wall totalRef={nightTotal} labelsRef={nightLabels}>
              <p
                ref={left}
                className="display text-[calc(5.8*var(--u))] leading-[calc(4*var(--u))] text-noon opacity-0"
              >
                {DAY_LEFT} left
              </p>
            </Wall>
          </div>
        </Light>

        <div ref={foods} className="absolute inset-0 will-change-transform">
          {STATIONS.map((s) => (
            <div
              key={s.key}
              className="absolute bottom-[calc(100%-var(--table)-6*var(--u))] -translate-x-1/2"
              style={{
                left: `${(s.stop + s.x) * 100}%`,
                width: `calc(${s.width} * var(--u))`,
              }}
            >
              {s.key === 'burger' ? (
                <Slate
                  sizes="65vw"
                  className="absolute top-[calc(100%-6.7*var(--u))] left-1/2 w-[calc(65*var(--u))] -translate-x-1/2"
                />
              ) : null}
              <Cutout
                name={s.key}
                sizes={`${Math.round(s.width)}vw`}
                className={cn(
                  'relative food-lift',
                  s.key === 'burger' && 'mb-[calc(1.3*var(--u))]',
                )}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const CARDS = [
  {
    key: 'morning',
    foods: ['croissant'],
    title: 'Croissant',
    line: logLine('croissant'),
    total: 244,
    wall: 'bg-paper text-ink',
    table: 'bg-paper-deep',
  },
  {
    key: 'noon',
    foods: ['chicken', 'fries'],
    title: 'Chicken and fries',
    line: '1:05 PM · 317 g · 724 kcal',
    total: 968,
    wall: 'bg-noon text-ink',
    table: 'bg-noon-deep',
  },
  {
    key: 'afternoon',
    foods: ['avocado'],
    title: 'Avocado',
    line: logLine('avocado'),
    total: 1128,
    wall: 'bg-leaf text-ink',
    table: 'bg-leaf-deep',
  },
  {
    key: 'evening',
    foods: ['burger'],
    title: 'Cheeseburger',
    line: logLine('burger'),
    total: 1779,
    wall: 'bg-evening text-paper',
    table: 'bg-leaf-ink',
  },
] satisfies ReadonlyArray<{
  key: string
  foods: ReadonlyArray<CutoutName>
  title: string
  line: string
  total: number
  wall: string
  table: string
}>

const CARD_WIDTH: Record<CutoutName, string> = {
  croissant: 'left-1/2 w-[92%] -translate-x-1/2',
  chicken: 'left-[4%] w-[58%]',
  fries: 'right-[-2%] w-[64%]',
  avocado: 'left-1/2 w-[56%] -translate-x-1/2',
  burger: 'left-1/2 w-[80%] -translate-x-1/2',
}

/** The same day as a row to swipe: phones, reduced motion and no JavaScript. */
function SwipeRow() {
  return (
    <div className="bg-paper py-14 md:py-20 stage:hidden">
      <div className="container-page">
        <h2 className="display max-w-[15ch] text-[clamp(2.75rem,1.6rem+4.6vw,5rem)] leading-none md:max-w-none">
          {HEADING}
        </h2>
      </div>
      <div
        role="region"
        aria-label="One example day, meal by meal"
        // Scrollable, so the keyboard needs a way in.
        tabIndex={0}
        className="mt-8 snap-x snap-mandatory overflow-x-auto overscroll-x-contain focus-visible:-outline-offset-4"
      >
        <ol className="flex w-max">
          {CARDS.map((card) => (
            <li
              key={card.key}
              className={cn(
                'relative h-[33rem] w-[min(82vw,24rem)] shrink-0 snap-start overflow-hidden',
                card.wall,
              )}
            >
              <div
                className={cn(
                  'absolute inset-x-0 top-[22rem] bottom-0',
                  card.table,
                )}
              />
              <div className="relative px-5 pt-5">
                <p>
                  <Digits
                    value={formatNumber(card.total)}
                    className="block text-[min(30vw,9rem)] leading-none"
                  />
                  <span className="font-medium">{GOAL_LINE}</span>
                </p>
              </div>
              {card.foods.map((name) => (
                <div
                  key={name}
                  className={cn('absolute bottom-[7.5rem]', CARD_WIDTH[name])}
                >
                  <Cutout name={name} sizes="(min-width: 30rem) 22rem, 75vw" />
                </div>
              ))}
              <div className="absolute inset-x-5 top-[27rem]">
                <h3 className="display text-[2.125rem] leading-none">
                  {card.title}
                </h3>
                <p className="mt-1.5 font-medium">{card.line}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="container-page mt-7 flex items-end justify-between gap-4">
        <p className="display text-[4rem] leading-[0.9] whitespace-nowrap">
          {DAY_LEFT} left
        </p>
        <p className="text-right font-medium">
          {formatNumber(DAY_TOTALS.calories)} {GOAL_LINE}
          <span className="block font-normal text-ink-soft">Example day</span>
        </p>
      </div>
    </div>
  )
}

export function OneDay() {
  return (
    <section aria-label="One day, logged" className="relative bg-paper">
      <SwipeRow />
      {/* What the pinned stage shows, for screen readers. */}
      <div className="hidden stage:block">
        <div className="sr-only">
          <h2>{HEADING}</h2>
          <ol>
            {ENTRIES.map((e) => (
              <li key={e.key}>
                {e.name}: {logLine(e.key)}
              </li>
            ))}
          </ol>
          <p>
            Example day: {formatNumber(DAY_TOTALS.calories)} {GOAL_LINE},{' '}
            {DAY_LEFT} left.
          </p>
        </div>
      </div>
      <Stage />
    </section>
  )
}
