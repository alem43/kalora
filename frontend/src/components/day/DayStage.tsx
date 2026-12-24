import type { CSSProperties, ReactNode } from 'react'
import { formatGrams, formatNumber } from '#/lib/nutrients'
import type { ReportedSum } from '#/lib/nutrients'
import { LIGHTS } from '#/lib/light'
import type { Light } from '#/lib/light'
import { cn } from '@/lib/utils'
import { Digits } from '../Digits'
import { Cutout, Slate } from '../landing/Cutout'
import type { CutoutName } from '../landing/cutouts'
import ReportedGrams from '../ReportedGrams'

export type DayWord = {
  id: string | number
  name: string
  kcal: number
  /** Already formatted for the reader, for example "8:10 AM". */
  time: string
  /** Logged while the page was open. */
  fresh?: boolean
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

/** How wide each food stands on the table, against the widest. */
const FOOD_WIDTH: Record<CutoutName, string> = {
  croissant: 'w-full',
  chicken: 'w-[88%]',
  fries: 'w-[96%]',
  avocado: 'w-[56%]',
  burger: 'w-[78%]',
}

function OnTheTable({ food, light }: { food: CutoutName; light: Light }) {
  return (
    <div
      key={food}
      aria-hidden="true"
      className="relative flex animate-serve justify-center [animation-delay:250ms]"
    >
      {light === 'evening' && food === 'burger' ? (
        <Slate
          sizes="26rem"
          className="absolute bottom-[-7%] left-1/2 w-[118%] -translate-x-1/2"
        />
      ) : null}
      <Cutout
        name={food}
        decorative
        loading="eager"
        sizes="24rem"
        shadow={0.85}
        className={cn('relative', FOOD_WIDTH[food])}
      />
    </div>
  )
}

/** "321 left": the number rolls when it changes, the word stays. */
function Headline({
  as: Heading,
  value,
  unit,
  beside,
  className,
}: {
  as: 'h1' | 'h3'
  value: number
  unit: string
  /** Width taken by what stands beside the headline on a wide stage. */
  beside: string
  className?: string
}) {
  const number = formatNumber(value)
  // Width in em, from the cells of `digit-cell` and the letters of the unit.
  const width =
    [...number].reduce((w, c) => w + (c === ',' ? 0.2 : 0.53), 0) +
    unit.length * 0.43 +
    0.15
  return (
    <Heading
      style={{ '--w': width.toFixed(2), '--beside': beside } as CSSProperties}
      className={cn(
        'display -ml-[0.02em] pt-3 text-[min(calc((100cqi-2.5rem)/var(--w)),13rem)] leading-[0.92] whitespace-nowrap @3xl:pt-4 @3xl:text-[min(calc((100cqi-6rem)/var(--w)),13rem)] @5xl:text-[min(calc((100cqi-6rem-var(--beside))/var(--w)),13rem)]',
        className,
      )}
    >
      <Digits value={number} />
      <span className="ml-[0.16em]">{unit}</span>
    </Heading>
  )
}

type DayStageProps = {
  date: string
  light: Light
  /** What stands on the table; false for nothing. */
  food?: CutoutName | false
  /** The big number and the word after it. */
  value: number
  unit: string
  goal: number | null
  totals: DayTotals
  words: ReadonlyArray<DayWord>
  actions?: ReactNode
  goalLink?: ReactNode
  /** Shown in place of the words on a day with nothing logged. */
  empty?: ReactNode
  headingLevel?: 'h1' | 'h3'
  /** The words land by themselves, for a page that has just loaded. */
  arriving?: boolean
  /** Side padding or a page column. */
  inner?: string
  className?: string
}

/**
 * What is left today, and what was eaten. Each food's name is sized by the
 * square root of its calories, so a food with four times the calories is
 * twice as tall. The ground is the light of the hour.
 */
export function DayStage({
  date,
  light,
  food,
  value,
  unit,
  goal,
  totals,
  words,
  actions,
  goalLink,
  empty,
  headingLevel = 'h1',
  arriving = false,
  inner = 'px-5 @3xl:px-12',
  className,
}: DayStageProps) {
  const style = LIGHTS[light]
  const standing = food === false ? null : (food ?? style.food)
  // Many words are set a little smaller, so a full day stays one glance.
  const crowd = words.length > 9 ? 0.86 : 1

  const top = (
    <div className="flex items-center justify-between gap-5">
      <p className="font-medium @3xl:text-lg">{date}</p>
      <div className="hidden gap-3 @3xl:flex">{actions}</div>
    </div>
  )
  const actionsBelow = actions ? (
    <div className="mt-5 grid grid-cols-2 gap-3 @3xl:hidden">{actions}</div>
  ) : null

  if (empty)
    return (
      <div
        className={cn(
          '@container transition-colors duration-700',
          style.wall,
          className,
        )}
      >
        <div className={cn('pt-6 pb-7 @3xl:pt-8 @3xl:pb-10', inner)}>
          {top}
          <Headline
            as={headingLevel}
            value={value}
            unit={unit}
            beside="0rem"
            className="@5xl:text-[min(calc((100cqi-6rem)/var(--w)),18rem)] @5xl:leading-[0.98]"
          />
          {actionsBelow}
        </div>
        <div className={cn('transition-colors duration-700', style.table)}>
          <div
            className={cn(
              'grid gap-x-12 gap-y-6 pt-7 pb-10 @3xl:grid-cols-2 @3xl:pb-14',
              inner,
            )}
          >
            {empty}
            {standing ? (
              <div className="mx-auto w-[min(62cqi,16rem)] self-end @3xl:w-full @3xl:max-w-[32rem] @5xl:-mt-40">
                <OnTheTable food={standing} light={light} />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    )

  return (
    <div
      className={cn(
        '@container relative transition-colors duration-700',
        style.wall,
        className,
      )}
    >
      {standing ? (
        <div
          aria-hidden="true"
          className={cn(
            'absolute inset-x-0 bottom-0 h-20 transition-colors duration-700 @3xl:h-28',
            style.table,
          )}
        />
      ) : null}
      <div className={cn('relative pt-6 @3xl:pt-8', inner)}>
        {top}

        <div
          className={cn(
            'grid @5xl:gap-x-12',
            standing && '@5xl:grid-cols-[minmax(0,1fr)_23rem]',
          )}
        >
          <Headline
            as={headingLevel}
            value={value}
            unit={unit}
            beside={standing ? '26rem' : '0rem'}
          />

          <p
            className={cn(
              'mt-3 max-w-[38rem] leading-normal @3xl:mt-5 @3xl:text-lg',
              standing && '@5xl:mt-0 @5xl:mb-3 @5xl:self-end',
            )}
          >
            <strong className="font-semibold">
              {goal
                ? `${formatNumber(totals.calories)} of ${formatNumber(goal)} kcal logged.`
                : 'Logged today.'}
            </strong>{' '}
            {formatGrams(totals.protein)} g protein, {formatGrams(totals.carbs)}{' '}
            g carbs, {formatGrams(totals.fat)} g fat,{' '}
            <ReportedGrams {...totals.fiber} unit=" g" /> fiber,{' '}
            <ReportedGrams {...totals.sugar} unit=" g" /> sugar. {goalLink}
          </p>

          {actionsBelow}

          <ol
            className={cn(
              'mt-7 flex flex-wrap content-start items-end gap-x-5 gap-y-3.5 @3xl:mt-10 @3xl:gap-x-10 @3xl:gap-y-5',
              standing ? 'pb-6 @5xl:pb-36' : 'pb-9 @3xl:pb-14',
            )}
          >
            {words.map((word, i) => (
              <li
                key={word.id}
                data-part=""
                style={{ '--i': word.fresh ? 0 : i } as CSSProperties}
                className={cn(
                  'flex flex-col [--k:2.4] @3xl:[--k:3.05] @6xl:[--k:3.7]',
                  arriving &&
                    'animate-word-in [animation-delay:calc(var(--i)*60ms+150ms)]',
                )}
              >
                <span className="pl-px text-sm leading-tight whitespace-nowrap tabular-nums @3xl:text-[0.9375rem]">
                  {word.time}, {formatNumber(word.kcal)} kcal
                </span>
                <span
                  className="display leading-[1.02] whitespace-nowrap"
                  style={{
                    fontSize: `min(max(1.3125rem, calc(var(--k) * ${(Math.sqrt(word.kcal) * crowd).toFixed(2)}px)), calc((100cqi - 2.5rem) / ${(word.name.length * LETTER).toFixed(2)}))`,
                  }}
                >
                  {word.name}
                </span>
              </li>
            ))}
          </ol>

          {standing ? (
            <div className="mx-auto w-[min(62cqi,15rem)] self-end pb-7 @3xl:mr-0 @3xl:w-[20rem] @3xl:pb-10 @5xl:ml-0 @5xl:w-full">
              <OnTheTable food={standing} light={light} />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
