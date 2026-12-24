import { Fragment, useEffect, useId, useRef, useState } from 'react'
import type { Verdict } from '#/lib/verdicts'
import { formatTime } from '#/lib/day'
import { formatNumber } from '#/lib/nutrients'
import type { ReportedSum } from '#/lib/nutrients'
import { ReportedGrams } from '#/components/ReportedGrams'
import { MealNotes } from '#/components/MealNotes'
import { EntryLine, MealColumn } from '#/components/day/MealColumn'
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
  meal: string
  rows: Array<MealRow>
  totals: MealTotals
  verdict: Verdict
  onRemove: (id: number) => Promise<void>
  /** Entries added since the log was last loaded; they are highlighted once. */
  freshIds?: ReadonlySet<number>
  headingLevel?: 'h2' | 'h3'
  wide?: boolean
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
    <li className={cn('group/row', fresh && 'animate-word-in')}>
      <EntryLine
        name={row.name}
        kcal={row.kcal}
        meta={`${row.date ? formatTime(row.date) : 'No time'}, ${formatNumber(row.quantity)} g`}
        action={
          state === 'idle' ? (
            <Button
              ref={triggerRef}
              variant="link"
              size="xs"
              className="h-auto min-h-6 px-0 text-[0.9375rem] font-normal text-current pointer-coarse:min-h-11 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100"
              onClick={() => setState('confirm')}
              aria-label={`Remove ${row.name}`}
            >
              Remove
            </Button>
          ) : null
        }
      />

      {state !== 'idle' ? (
        <div
          role="group"
          aria-labelledby={promptId}
          className="mt-3 flex animate-page-in flex-wrap items-center gap-x-4 gap-y-3 border border-ink bg-paper px-4 py-3 text-ink [--ring:var(--leaf-ink)]"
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
  meal,
  rows,
  totals,
  verdict,
  onRemove,
  freshIds,
  headingLevel = 'h2',
  wide,
}: MealSectionProps) {
  const ordered = [...rows].sort(
    (a, b) => (a.date?.getTime() ?? Infinity) - (b.date?.getTime() ?? Infinity),
  )
  const macros: Array<[string, ReportedSum]> = [
    ['protein', { value: totals.protein, complete: true }],
    ['carbs', { value: totals.carbs, complete: true }],
    ['fat', { value: totals.fat, complete: true }],
    ['fiber', totals.fiber],
    ['sugar', totals.sugar],
  ]

  return (
    <MealColumn
      meal={meal}
      kcal={totals.calories}
      headingLevel={headingLevel}
      wide={wide}
      summary={macros.map(([label, { value, complete }], index) => (
        <Fragment key={label}>
          <span className="whitespace-nowrap">
            <ReportedGrams value={value} complete={complete} unit=" g" />{' '}
            {label}
            {index < macros.length - 1 ? ',' : ''}
          </span>{' '}
        </Fragment>
      ))}
      notes={
        <MealNotes
          verdict={verdict}
          className="bg-paper text-ink [--ring:var(--leaf-ink)]"
        />
      }
    >
      {ordered.map((row) => (
        <EntryRow
          key={row.id}
          row={row}
          fresh={freshIds?.has(row.id) ?? false}
          onRemove={onRemove}
        />
      ))}
    </MealColumn>
  )
}

export default MealSection
