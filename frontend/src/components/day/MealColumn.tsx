import type { ReactNode } from 'react'
import { formatNumber } from '#/lib/nutrients'

export type MealEntry = {
  id: string | number
  name: string
  kcal: number
  grams: number
  time: string
}

/** One meal: what was in it, and what Kalora noticed. */
export function MealColumn({
  title,
  kcal,
  entries,
  notes,
  headingLevel: Heading = 'h2',
}: {
  title: string
  kcal: number
  entries: ReadonlyArray<MealEntry>
  notes?: ReactNode
  headingLevel?: 'h2' | 'h4'
}) {
  return (
    <section aria-label={title} className="flex min-w-0 flex-col">
      <div className="flex items-baseline justify-between gap-3">
        <Heading className="display text-[2.25rem] leading-none @3xl:text-[2.5rem]">
          {title}
        </Heading>
        <p className="text-[1.0625rem] font-semibold whitespace-nowrap tabular-nums">
          {formatNumber(kcal)} kcal
        </p>
      </div>
      <ul className="mt-4 flex flex-col gap-3 tabular-nums">
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 leading-snug"
          >
            <span className="font-medium">{entry.name}</span>
            <span className="text-right font-medium">
              {formatNumber(entry.kcal)}
              <span className="sr-only"> kcal</span>
            </span>
            <span className="text-[0.9375rem] text-ink-soft">
              {entry.time}, {formatNumber(entry.grams)} g
            </span>
          </li>
        ))}
      </ul>
      {notes ? <div className="mt-4">{notes}</div> : null}
    </section>
  )
}
