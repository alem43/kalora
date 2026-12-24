import type { ReactNode } from 'react'
import { formatNumber } from '#/lib/nutrients'
import { LIGHTS, mealLight } from '#/lib/light'
import { cn } from '@/lib/utils'

const COLUMNS: Record<number, string> = {
  1: '',
  2: '@2xl:grid-cols-2',
  3: '@4xl:grid-cols-3',
}

/** The day's meals side by side, each in its own light, as one wall. */
export function MealWall({
  count,
  className,
  children,
}: {
  count: number
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('@container', className)}>
      <div
        className={cn(
          'grid',
          COLUMNS[count] ?? '@2xl:grid-cols-2 @5xl:grid-cols-4',
        )}
      >
        {children}
      </div>
    </div>
  )
}

/** One meal: what was in it, and what Kalora noticed. */
export function MealColumn({
  meal,
  kcal,
  summary,
  notes,
  headingLevel: Heading = 'h2',
  wide = false,
  children,
}: {
  meal: string
  kcal: number
  summary?: ReactNode
  notes?: ReactNode
  headingLevel?: 'h2' | 'h3' | 'h4'
  /** The day's only meal: the notes go beside the entries. */
  wide?: boolean
  /** The entries, as list items. */
  children: ReactNode
}) {
  const title = meal.charAt(0).toUpperCase() + meal.slice(1)
  return (
    <section
      aria-label={title}
      className={cn(
        'flex min-w-0 flex-col px-5 pt-7 pb-6 @2xl:px-6 @2xl:pt-8',
        wide && '@3xl:grid @3xl:grid-cols-2 @3xl:gap-x-14 @3xl:px-8 @3xl:pb-8',
        LIGHTS[mealLight(meal)].panel,
      )}
    >
      <div className="flex grow flex-col">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <Heading className="display text-[2.5rem] leading-none">
            {title}
          </Heading>
          <p className="text-[1.0625rem] font-semibold whitespace-nowrap tabular-nums">
            {formatNumber(kcal)} kcal
          </p>
        </div>
        <ul className="mt-5 mb-6 flex flex-col gap-3.5 tabular-nums">
          {children}
        </ul>
      </div>
      {summary || notes ? (
        <div className={cn(wide && '@3xl:pt-2')}>
          {summary ? (
            <p className="mb-3 text-[0.9375rem] leading-snug">{summary}</p>
          ) : null}
          {notes}
        </div>
      ) : null}
    </section>
  )
}

/** A food in a meal. `action` sits under the calories. */
export function EntryLine({
  name,
  kcal,
  meta,
  action,
}: {
  name: string
  kcal: number
  meta: string
  action?: ReactNode
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 leading-snug">
      <span className="font-medium break-words">{name}</span>
      <span className="text-right font-medium">
        {formatNumber(kcal)}
        <span className="sr-only"> kcal</span>
      </span>
      <span className="text-[0.9375rem]">{meta}</span>
      <span className="justify-self-end">{action}</span>
    </div>
  )
}
