import { useEffect, useMemo, useRef, useState } from 'react'
import {
  MINUTES_PER_DAY,
  clusterByTime,
  mergeCrowded,
  formatTime,
  minutesOfDay,
} from '#/lib/day'
import { formatNumber } from '#/lib/nutrients'
import { cn } from '@/lib/utils'

export type DayLineEntry = {
  id: number
  name: string
  kcal: number
  date: Date
}

type DayLineProps = {
  /** Today's entries only, with readable times. */
  entries: Array<DayLineEntry>
  now: Date
}

/** Late-meal threshold used by lib/verdicts. */
const LATE_HOUR = 22
const LABEL_HOURS = [0, 6, 12, 18, 24]

/** Dot diameter in px, scaled by calories. Narrow lines use smaller dots. */
function dotSize(kcal: number, narrow = false) {
  const size = Math.min(
    36,
    Math.max(12, 8 + Math.sqrt(Math.max(kcal, 0)) * 1.05),
  )
  return Math.round(narrow ? Math.max(12, size * 0.78) : size)
}

/** Pressable area around a dot, at least 28px. */
function hitSize(kcal: number, narrow = false) {
  return Math.max(dotSize(kcal, narrow) + (narrow ? 6 : 10), 28)
}

function pct(minutes: number) {
  return (minutes / MINUTES_PER_DAY) * 100
}

function rangeLabel(start: Date, end: Date) {
  const a = formatTime(start)
  const b = formatTime(end)
  return a === b ? a : `${a}–${b}`
}

/**
 * Logged entries on a 24-hour line. Entries whose dots would overlap at the
 * current width are drawn as one cluster.
 */
export function DayLine({ entries, now }: DayLineProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [hovered, setHovered] = useState<number | null>(null)
  const [pinned, setPinned] = useState<number | null>(null)

  useEffect(() => {
    const el = trackRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const hourLabel = useMemo(() => {
    const format = new Intl.DateTimeFormat([], { hour: 'numeric' })
    return (hour: number) => format.format(new Date(2000, 0, 1, hour % 24))
  }, [])

  const narrow = width > 0 && width < 560

  // Cluster entries closer than ~32px, and never less than 30 minutes apart.
  const windowMinutes =
    width > 0 ? Math.max(30, (32 / width) * MINUTES_PER_DAY) : 30

  const clusters = useMemo(() => {
    const grouped = clusterByTime(
      entries.map((entry) => ({
        minutes: minutesOfDay(entry.date),
        kcal: entry.kcal,
        item: entry,
      })),
      windowMinutes,
    )
    if (width <= 0) return grouped
    // Then merge neighbours whose pressable areas would still touch.
    return mergeCrowded(
      grouped,
      (a, b) =>
        ((hitSize(a.kcal, narrow) + hitSize(b.kcal, narrow)) / 2 + 2) *
        (MINUTES_PER_DAY / width),
    )
  }, [entries, windowMinutes, width, narrow])

  useEffect(() => {
    setPinned(null)
    setHovered(null)
  }, [clusters.length])

  const sorted = [...entries].sort(
    (a, b) => a.date.getTime() - b.date.getTime(),
  )
  const first = sorted.at(0)
  const last = sorted.at(-1)
  const shown = hovered ?? pinned
  const active = shown !== null ? clusters[shown] : undefined
  const latest = clusters.at(-1)
  const lateStart = new Date(now)
  lateStart.setHours(LATE_HOUR, 0, 0, 0)
  // The 22:00 label collides with the 24:00 label on narrower lines.
  const showLateLabel = width >= 900

  const describe = (cluster: NonNullable<typeof active>) => (
    <>
      <span className="font-semibold text-ink tabular-nums">
        {rangeLabel(cluster.items[0].date, cluster.items.at(-1)!.date)} ·{' '}
        {formatNumber(cluster.kcal)} kcal
      </span>{' '}
      <span className="text-ink">
        {cluster.items.map((item) => item.name).join('; ')}
      </span>
    </>
  )

  return (
    <section
      aria-labelledby="day-line-heading"
      className="border-t border-ink pt-8 pb-10 md:pt-10 md:pb-12"
    >
      <h2 id="day-line-heading" className="sr-only">
        When you ate
      </h2>

      <div ref={trackRef} className="relative h-16">
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 bg-wash"
          style={{ left: `${pct(LATE_HOUR * 60)}%` }}
        />

        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-px bg-ink"
        />
        {LABEL_HOURS.map((hour) => (
          <span
            key={hour}
            aria-hidden="true"
            className="absolute top-full h-1.5 w-px bg-ink"
            style={{
              left: `${pct(hour * 60)}%`,
              transform: hour === 24 ? 'translateX(-1px)' : undefined,
            }}
          />
        ))}

        <div
          aria-hidden="true"
          className="absolute top-0 -bottom-1.5 w-0.5 -translate-x-1/2 bg-leaf-ink"
          style={{ left: `${pct(minutesOfDay(now))}%` }}
        />

        {clusters.map((cluster, index) => {
          const size = dotSize(cluster.kcal, narrow)
          const hit = hitSize(cluster.kcal, narrow)
          const startDate = cluster.items[0].date
          const endDate = cluster.items.at(-1)!.date
          const isActive = shown === index
          const label = `${rangeLabel(startDate, endDate)}, ${cluster.items.length} ${cluster.items.length === 1 ? 'entry' : 'entries'}, ${formatNumber(cluster.kcal)} kcal: ${cluster.items.map((item) => item.name).join('; ')}`
          return (
            <button
              key={`${cluster.start}-${cluster.items[0].id}`}
              type="button"
              aria-label={label}
              aria-pressed={pinned === index}
              onClick={() => setPinned((p) => (p === index ? null : index))}
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(index)}
              onBlur={() => setHovered(null)}
              className="group absolute bottom-0 flex -translate-x-1/2 translate-y-1/2 cursor-pointer items-center justify-center focus-visible:outline-offset-0"
              style={{
                width: hit,
                height: hit,
                left: `clamp(${hit / 2}px, ${pct(cluster.at)}%, calc(100% - ${hit / 2}px))`,
              }}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'rounded-full transition-[background-color,scale] duration-200 ease-soft',
                  isActive
                    ? 'scale-110 bg-leaf outline-2 outline-offset-2 outline-ink'
                    : 'bg-ink group-hover:scale-110',
                )}
                style={{ width: size, height: size }}
              />
            </button>
          )
        })}
      </div>

      <div
        aria-hidden="true"
        className="relative mt-4 h-5 text-[0.9375rem] leading-5 whitespace-nowrap text-ink-muted tabular-nums"
      >
        {LABEL_HOURS.map((hour) => (
          <span
            key={hour}
            className={cn(
              'absolute top-0',
              hour === 0
                ? 'left-0'
                : hour === 24
                  ? 'right-0'
                  : '-translate-x-1/2',
            )}
            style={
              hour === 0 || hour === 24
                ? undefined
                : { left: `${pct(hour * 60)}%` }
            }
          >
            {hourLabel(hour)}
          </span>
        ))}
        {showLateLabel ? (
          <span
            className="absolute top-0 -translate-x-1/2"
            style={{ left: `${pct(LATE_HOUR * 60)}%` }}
          >
            {hourLabel(LATE_HOUR)}
          </span>
        ) : null}
      </div>

      <div className="mt-5 flex flex-col gap-2 text-base md:flex-row md:items-baseline md:justify-between md:gap-8">
        <p aria-live="polite" className="min-w-0 text-ink-soft">
          {active ? (
            describe(active)
          ) : latest ? (
            <>
              <span className="text-ink-soft">Latest</span> {describe(latest)}
            </>
          ) : null}
        </p>
        <p className="flex shrink-0 flex-col gap-1 text-ink-soft tabular-nums md:flex-row md:items-baseline md:gap-x-2">
          <span>
            {entries.length === 1 && first
              ? `One entry at ${formatTime(first.date)}`
              : first && last
                ? `${entries.length} entries, ${rangeLabel(first.date, last.date)}`
                : null}
          </span>
          <span aria-hidden="true" className="hidden md:inline">
            ·
          </span>
          <span className="inline-flex items-baseline gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-4 translate-y-px border border-ink/25 bg-wash"
            />
            After {formatTime(lateStart)}
          </span>
        </p>
      </div>
    </section>
  )
}

export default DayLine
