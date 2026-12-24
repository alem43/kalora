export const MINUTES_PER_DAY = 24 * 60

export function localDayKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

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

export function formatTime(date: Date): string {
  timeFormat ??= new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
  return timeFormat.format(date)
}

export function toTimeInputValue(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}
