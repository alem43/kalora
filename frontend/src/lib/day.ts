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

/** "8:10" or "8:10 AM", following the reader's locale. */
export function formatTime(date: Date): string {
  // toLocaleTimeString builds a new formatter on every call, which showed up
  // in render profiles; one cached formatter gives the same output.
  timeFormat ??= new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
  return timeFormat.format(date)
}

/** "08:10" in 24-hour form, for time inputs. */
export function toTimeInputValue(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}
