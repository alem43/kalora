import { Link } from '@tanstack/react-router'
import { formatNumber } from '#/lib/nutrients'
import type { ReportedSum } from '#/lib/nutrients'
import { ReportedGrams } from '#/components/ReportedGrams'
import { useAnimatedNumber } from '#/hooks/useAnimatedNumber'
import { cn } from '@/lib/utils'

type GoalProps = {
  /** Calories logged today. */
  total: number
  /** Daily calorie goal from the account; null when it is missing or not a positive number. */
  goal: number | null
}

/** Today's calories against the account's daily goal. */
const Goal = ({ total, goal }: GoalProps) => {
  const shown = useAnimatedNumber(total)
  const hasGoal = goal !== null
  const diff = hasGoal ? goal - shown : 0
  const share = hasGoal ? Math.min(100, Math.max(0, (total / goal) * 100)) : 0

  return (
    <div>
      <h2 className="sr-only">Calories today</h2>
      <p className="type-numeral -ml-[0.05em] text-ink">
        {formatNumber(shown)}
      </p>
      {hasGoal ? (
        <>
          <p className="mt-5 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-lg text-ink-soft tabular-nums md:text-xl">
            <span>of {formatNumber(goal)} kcal</span>
            <span className="font-semibold text-ink">
              {diff >= 0
                ? `${formatNumber(diff)} left`
                : `${formatNumber(-diff)} over`}
            </span>
          </p>
          <Link
            to="/how-it-works"
            hash="calorie-goal"
            className="mt-3 inline-block text-[0.9375rem] text-ink-soft underline decoration-1 underline-offset-4 hover:text-ink hover:decoration-2"
          >
            How is this goal calculated?
          </Link>
          <div aria-hidden="true" className="mt-5 h-1.5 max-w-xl bg-hairline">
            <div
              className={cn(
                'h-full transition-[width,background-color] duration-500 ease-soft',
                diff >= 0 ? 'bg-leaf' : 'bg-ink',
              )}
              style={{ width: `${share}%` }}
            />
          </div>
        </>
      ) : (
        <>
          <p className="mt-5 text-lg text-ink-soft md:text-xl">
            kcal logged today
          </p>
          <p className="type-caption measure mt-2 text-ink-soft">
            Your account has no daily calorie goal, so there's nothing to
            compare against.
          </p>
        </>
      )}
    </div>
  )
}

type MacroListProps = {
  protein: number
  carbs: number
  fat: number
  fiber: ReportedSum
  sugar: ReportedSum
}

/** Gram totals for the day. */
export function MacroList({
  protein,
  carbs,
  fat,
  fiber,
  sugar,
}: MacroListProps) {
  const rows: Array<[string, ReportedSum]> = [
    ['Protein', { value: protein, complete: true }],
    ['Carbs', { value: carbs, complete: true }],
    ['Fat', { value: fat, complete: true }],
    ['Fiber', fiber],
    ['Sugar', sugar],
  ]
  return (
    <div>
      <h2 className="sr-only">Nutrients today</h2>
      <dl className="grid max-w-2xl grid-cols-3 gap-x-4 gap-y-5 sm:grid-cols-5 sm:gap-x-6">
        {rows.map(([label, { value, complete }]) => (
          <div key={label} className="flex flex-col">
            <dt className="text-[0.9375rem] text-ink-muted">{label}</dt>
            <dd className="mt-1 text-2xl font-normal tracking-[-0.02em] whitespace-nowrap text-ink tabular-nums">
              <ReportedGrams
                value={value}
                complete={complete}
                unit={
                  <span className="text-[0.9375rem] tracking-normal text-ink-muted">
                    {' '}
                    g
                  </span>
                }
              />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export default Goal
