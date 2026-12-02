import { Fragment, useEffect, useId, useRef, useState } from 'react'
import type { Verdict } from '#/lib/verdicts'
import { formatTime } from '#/lib/day'
import { formatNumber } from '#/lib/nutrients'
import type { ReportedSum } from '#/lib/nutrients'
import { ReportedGrams } from '#/components/ReportedGrams'
import { MealNotes } from '#/components/MealNotes'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type MealRow = {
  id: number
  name: string
  quantity: number
  kcal: number
  /** Null when the API timestamp can't be read. */
  date: Date | null
}

export type MealTotals = {
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: ReportedSum
  sugar: ReportedSum
}

type MealSectionProps = {
  title: string
  rows: Array<MealRow>
  totals: MealTotals
  verdict: Verdict
  onRemove: (id: number) => Promise<void>
  /** Entries added since the log was last loaded; they are highlighted once. */
  freshIds?: ReadonlySet<number>
  headingLevel?: 'h2' | 'h3'
}

function EntryRow({
  row,
  fresh,
  onRemove,
}: {
  row: MealRow
  fresh: boolean
  onRemove: (id: number) => Promise<void>
}) {
  const [state, setState] = useState<'idle' | 'confirm' | 'removing' | 'error'>(
    'idle',
  )
  const promptId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)

  // Return focus to the Remove link when the confirmation closes with Keep.
  useEffect(() => {
    if (state === 'idle' && wasOpen.current) triggerRef.current?.focus()
    wasOpen.current = state !== 'idle'
  }, [state])

  const remove = async () => {
    setState('removing')
    try {
      await onRemove(row.id)
      // On success the row leaves the list when the day's log refreshes.
    } catch {
      setState('error')
    }
  }

  return (
    <li
      className={cn(
        'group/row py-2.5 transition-colors duration-150 ease-soft md:-mx-3 md:px-3 md:hover:bg-tint',
        fresh && 'max-md:-mx-3 max-md:px-3 animate-entry-in',
      )}
    >
      <div className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5 md:grid-cols-[4.75rem_minmax(0,1fr)_4rem_3.25rem_4rem]">
        <span className="text-[0.9375rem] whitespace-nowrap text-ink-soft tabular-nums">
          {row.date ? formatTime(row.date) : 'No time'}
        </span>
        <span className="text-base leading-snug break-words text-ink">
          {row.name}
        </span>
        <span className="col-start-2 row-start-2 text-[0.9375rem] text-ink-soft tabular-nums md:col-start-auto md:row-start-auto md:text-right">
          {formatNumber(row.quantity)} g
        </span>
        <span className="col-start-3 row-start-1 text-right text-base font-semibold text-ink tabular-nums md:col-start-auto md:row-start-auto">
          {formatNumber(row.kcal)}
          <span className="sr-only"> kcal</span>
        </span>
        <span className="col-start-3 row-start-2 justify-self-end md:col-start-auto md:row-start-auto">
          {state === 'idle' ? (
            <Button
              ref={triggerRef}
              variant="link"
              size="xs"
              className="h-auto min-h-6 px-0 text-[0.9375rem] font-normal text-ink-soft hover:text-ink pointer-coarse:min-h-11 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100"
              onClick={() => setState('confirm')}
              aria-label={`Remove ${row.name}`}
            >
              Remove
            </Button>
          ) : null}
        </span>
      </div>

      {state !== 'idle' ? (
        <div
          role="group"
          aria-labelledby={promptId}
          className="mt-3 flex animate-page-in flex-wrap items-center gap-x-4 gap-y-3 border border-ink bg-paper px-4 py-3"
        >
          <p
            id={promptId}
            role={state === 'error' ? 'alert' : undefined}
            className="type-body grow text-ink"
          >
            {state === 'error'
              ? "Couldn't remove this entry. It's still in your log. Try again."
              : 'Remove this entry from your log?'}
          </p>
          <div className="flex gap-2">
            <Button
              variant="destructive"
              size="sm"
              loading={state === 'removing'}
              onClick={remove}
              autoFocus
            >
              {state === 'error' ? 'Try again' : 'Remove'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={state === 'removing'}
              onClick={() => setState('idle')}
            >
              Keep
            </Button>
          </div>
        </div>
      ) : null}
    </li>
  )
}

export function MealSection({
  title,
  rows,
  totals,
  verdict,
  onRemove,
  freshIds,
  headingLevel = 'h2',
}: MealSectionProps) {
  const Heading = headingLevel
  const ordered = [...rows].sort(
    (a, b) => (a.date?.getTime() ?? Infinity) - (b.date?.getTime() ?? Infinity),
  )
  const macros: Array<[string, ReportedSum]> = [
    ['Protein', { value: totals.protein, complete: true }],
    ['Carbs', { value: totals.carbs, complete: true }],
    ['Fat', { value: totals.fat, complete: true }],
    ['Fiber', totals.fiber],
    ['Sugar', totals.sugar],
  ]

  return (
    <section aria-label={title} className="min-w-0">
      <div className="flex items-baseline justify-between gap-4 md:mr-[4.75rem]">
        <Heading className="type-heading text-ink">{title}</Heading>
        <p className="text-base whitespace-nowrap text-ink-soft tabular-nums">
          {formatNumber(totals.calories)} kcal
        </p>
      </div>
      <p className="mt-1 text-[0.9375rem] text-ink-soft tabular-nums">
        {macros.map(([label, { value, complete }], index) => (
          <Fragment key={label}>
            <span className="whitespace-nowrap">
              {label}{' '}
              <ReportedGrams value={value} complete={complete} unit=" g" />
              {index < macros.length - 1 ? (
                <span aria-hidden="true"> ·</span>
              ) : null}
            </span>{' '}
          </Fragment>
        ))}
      </p>

      <ol className="mt-4">
        {ordered.map((row) => (
          <EntryRow
            key={row.id}
            row={row}
            fresh={freshIds?.has(row.id) ?? false}
            onRemove={onRemove}
          />
        ))}
      </ol>
      <MealNotes verdict={verdict} className="mt-4" />
    </section>
  )
}

export default MealSection
