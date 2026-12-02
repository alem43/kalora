/**
 * Local-time helpers for the daily log.
 *
 * Every function reads dates in the browser's own time zone, the same way the
 * rest of the app does (Date#getHours and friends). Nothing here assumes how
 * the API decides which entries belong to "today".
 */

export const MINUTES_PER_DAY = 24 * 60

/** "2026-12-01" for the local calendar day of `date`. */
export function localDayKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Minutes since local midnight, 0 to 1439. */
export function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes()
}

/** Parses an API timestamp. Returns null when it cannot be read as a date. */
export function parseLoggedAt(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

const weekdayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long' })
const dayMonthFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
})
const dayMonthYearFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/** { weekday: "Tuesday", date: "1 December" }, with the year when it is not `now`'s year. */
export function dayHeading(date: Date, now: Date) {
  return {
    weekday: weekdayFormat.format(date),
    date: (date.getFullYear() === now.getFullYear()
      ? dayMonthFormat
      : dayMonthYearFormat
    ).format(date),
  }
}

let timeFormat: Intl.DateTimeFormat | undefined

/** "08:10" or "8:10 AM", following the reader's locale. */
export function formatTime(date: Date): string {
  // toLocaleTimeString builds a new formatter on every call, which showed up
  // in render profiles; one cached formatter gives the same output.
  timeFormat ??= new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  })
  return timeFormat.format(date)
}

/** "08:10" in 24-hour form, for time inputs. */
export function toTimeInputValue(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export type Cluster<T> = {
  /** Minutes of day of the first and last item. */
  start: number
  end: number
  /** Where to draw the cluster: the calorie-weighted mean time. */
  at: number
  kcal: number
  items: Array<T>
}

/**
 * Groups items that fall within `windowMinutes` of the first item of the group,
 * so marks that would sit on top of each other are drawn once.
 */
export function clusterByTime<T>(
  items: Array<{ minutes: number; kcal: number; item: T }>,
  windowMinutes: number,
): Array<Cluster<T>> {
  const sorted = [...items].sort((a, b) => a.minutes - b.minutes)
  const clusters: Array<Cluster<T>> = []
  let weighted = 0
  let weight = 0
  for (const entry of sorted) {
    const last = clusters.at(-1)
    if (last && entry.minutes - last.start <= windowMinutes) {
      last.end = entry.minutes
      last.kcal += entry.kcal
      last.items.push(entry.item)
    } else {
      if (last)
        last.at = weight > 0 ? weighted / weight : (last.start + last.end) / 2
      weighted = 0
      weight = 0
      clusters.push({
        start: entry.minutes,
        end: entry.minutes,
        at: entry.minutes,
        kcal: entry.kcal,
        items: [entry.item],
      })
    }
    const w = Math.max(entry.kcal, 1)
    weighted += entry.minutes * w
    weight += w
  }
  const last = clusters.at(-1)
  if (last)
    last.at = weight > 0 ? weighted / weight : (last.start + last.end) / 2
  return clusters
}

/**
 * Merges neighbouring clusters whose marks would still touch once drawn.
 * `minGap(a, b)` returns the smallest distance, in minutes, the two may keep.
 */
export function mergeCrowded<T>(
  clusters: Array<Cluster<T>>,
  minGap: (a: Cluster<T>, b: Cluster<T>) => number,
): Array<Cluster<T>> {
  const out = clusters.map((c) => ({ ...c, items: [...c.items] }))
  let merged = true
  while (merged) {
    merged = false
    for (let i = 1; i < out.length; i++) {
      const a = out[i - 1]
      const b = out[i]
      if (b.at - a.at < minGap(a, b)) {
        const kcal = a.kcal + b.kcal
        const at =
          kcal > 0 ? (a.at * a.kcal + b.at * b.kcal) / kcal : (a.at + b.at) / 2
        out.splice(i - 1, 2, {
          start: a.start,
          end: b.end,
          at,
          kcal,
          items: [...a.items, ...b.items],
        })
        merged = true
        break
      }
    }
  }
  return out
}
