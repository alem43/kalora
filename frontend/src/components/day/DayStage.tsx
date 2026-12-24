import type { CSSProperties, ReactNode } from 'react'
import { formatGrams, formatNumber } from '#/lib/nutrients'
import type { ReportedSum } from '#/lib/nutrients'
import { cn } from '@/lib/utils'
import ReportedGrams from '../ReportedGrams'

export type DayWord = {
  id: string | number
  name: string
  kcal: number
  /** Already formatted for the reader, for example "8:10 AM". */
  time: string
}

export type DayTotals = {
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: ReportedSum
  sugar: ReportedSum
}

/** Average width of a letter in Amarante, in em: keeps long names on one line. */
const LETTER = 0.475

/**
 * What is left today, and what was eaten. Each food's name is sized by the
 * square root of its calories, so a food with four times the calories is
 * twice as tall.
 */
export function DayStage({
  date,
  goal,
  totals,
  words,
  headline,
  actions,
  goalLink,
  headingLevel: Heading = 'h1',
  className,
}: {
  date: string
  goal: number
  totals: DayTotals
  words: ReadonlyArray<DayWord>
  headline: string
  actions?: ReactNode
  goalLink?: ReactNode
  headingLevel?: 'h1' | 'h3'
  className?: string
}) {
  return (
    <div className={cn('@container bg-leaf text-ink', className)}>
      <div className="px-5 py-6 @3xl:px-12 @3xl:pt-8 @3xl:pb-13">
        <div className="flex items-center justify-between gap-5">
          <p className="font-medium @3xl:text-lg">{date}</p>
          <div className="hidden gap-3 @3xl:flex">{actions}</div>
        </div>
        <div className="mt-3 flex flex-col gap-3 @3xl:mt-4 @3xl:flex-row @3xl:items-end @3xl:justify-between @3xl:gap-8">
          <Heading className="display -ml-[0.02em] text-[min(26cqi,13rem)] leading-[0.92] whitespace-nowrap @3xl:text-[min(16.6cqi,13rem)]">
            {headline}
          </Heading>
          <p className="leading-normal @3xl:mb-3 @3xl:max-w-[25rem] @3xl:text-lg">
            <strong className="font-semibold">
              {formatNumber(totals.calories)} of {formatNumber(goal)} kcal
              logged.
            </strong>{' '}
            {formatGrams(totals.protein)} g protein, {formatGrams(totals.carbs)}{' '}
            g carbs, {formatGrams(totals.fat)} g fat,{' '}
            <ReportedGrams {...totals.fiber} unit=" g" /> fiber,{' '}
            <ReportedGrams {...totals.sugar} unit=" g" /> sugar. {goalLink}
          </p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 @3xl:hidden">{actions}</div>
        <ol className="mt-7 flex flex-wrap items-end gap-x-5 gap-y-3.5 @3xl:mt-10 @3xl:gap-x-11 @3xl:gap-y-5">
          {words.map((word, i) => (
            <li
              key={word.id}
              data-part=""
              style={{ '--i': i } as CSSProperties}
              className="flex flex-col [--k:2.4] @3xl:[--k:3.05] @6xl:[--k:3.7]"
            >
              <span className="pl-px text-sm leading-tight whitespace-nowrap tabular-nums @3xl:text-[0.9375rem]">
                {word.time}, {formatNumber(word.kcal)} kcal
              </span>
              <span
                className="display leading-[1.02] whitespace-nowrap"
                style={{
                  fontSize: `min(max(1.3125rem, calc(var(--k) * ${Math.sqrt(word.kcal).toFixed(2)}px)), calc((100cqi - 2.5rem) / ${(word.name.length * LETTER).toFixed(2)}))`,
                }}
              >
                {word.name}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
