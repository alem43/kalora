import { useEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import AccountData from '#/components/AccountData'
import Navbar from '#/components/Navbar'
import { DayStage } from '#/components/day/DayStage'
import type { DayTotals } from '#/components/day/DayStage'
import { MealWall } from '#/components/day/MealColumn'
import { MealSection } from '#/components/MealSection'
import type { MealRow, MealTotals } from '#/components/MealSection'
import { NotesDisclaimer } from '#/components/MealNotes'
import { SlowServerNotice } from '#/components/SlowServerNotice'
import { api, ApiError } from '#/lib/api'
import { generateMealVerdict } from '#/lib/verdicts'
import { sumReported } from '#/lib/nutrients'
import { shortFoodName } from '#/lib/food-name'
import { LIGHTS, ON_DARK, lightAt, photographOf } from '#/lib/light'
import type { MealCategory } from '#/lib/verdicts'
import { dayHeading, formatTime, localDayKey, parseLoggedAt } from '#/lib/day'
import { useFoodList, useRefreshFoods } from '#/hooks/useTodayFoods'
import { useRequireAuth } from '#/hooks/useAuth'
import { useLazyComponent, whenIdle } from '#/hooks/useLazyComponent'
import type { FoodEntry } from '#/hooks/useTodayFoods'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/dashboard')({
  component: RouteComponent,
})

const MEAL_ORDER = ['breakfast', 'lunch', 'snack', 'dinner']

/** Local hour of the meal's earliest entry; entries arrive in logging order. */
function firstHour(foods: Array<FoodEntry>) {
  const times = foods
    .map((f) => parseLoggedAt(f.loggedAt)?.getTime())
    .filter((t): t is number => t !== undefined)
  return times.length ? new Date(Math.min(...times)).getHours() : 0
}

// The log drawer and the food check dialog carry most of this page's
// JavaScript (drawer, dialog, command menu), yet stay closed until asked for.
// They load once the page is idle, so first paint and hydration skip them.
const importFoodLog = () => import('#/components/FoodLog')
const importShouldIEatThis = () => import('#/components/ShouldIEatThis')

const num = (value: unknown) => {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/** The current local time, set after mount so server and client markup match. */
function useNow(intervalMs = 60 * 1000) {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

type MealGroup = {
  meal: string
  rows: Array<MealRow>
  totals: MealTotals
  verdict: ReturnType<typeof generateMealVerdict>
}

/** Groups entries by meal type and runs the rule checks for each meal. */
function groupMeals(
  entries: Array<FoodEntry>,
  goal: number | null,
): Array<MealGroup> {
  const groups: Record<string, Array<FoodEntry>> = {}
  for (const food of entries) {
    const meal = food.mealType || 'snack'
    ;(groups[meal] ??= []).push(food)
  }
  const known = MEAL_ORDER.filter((m) => Object.hasOwn(groups, m))
  const other = Object.keys(groups).filter((m) => !MEAL_ORDER.includes(m))
  return [...known, ...other].map((meal) => {
    const foods = groups[meal]
    const sums = foods.reduce(
      (t, f) => ({
        calories: t.calories + num(f.calories),
        protein: t.protein + num(f.protein),
        carbs: t.carbs + num(f.carbs),
        fat: t.fat + num(f.fat),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    )
    const totals: MealTotals = {
      ...sums,
      fiber: sumReported(foods.map((f) => f.fiber)),
      sugar: sumReported(foods.map((f) => f.sugar)),
    }
    const verdict = generateMealVerdict({
      category: meal as MealCategory,
      calories: totals.calories,
      protein: totals.protein,
      carbs: totals.carbs,
      fats: totals.fat,
      fiber: totals.fiber.value,
      sugar: totals.sugar.value,
      fiberComplete: totals.fiber.complete,
      sugarComplete: totals.sugar.complete,
      hour: firstHour(foods),
      goal,
    })
    return {
      meal,
      totals,
      verdict,
      rows: foods.map((f) => ({
        id: f.id,
        name: f.foodName,
        quantity: num(f.quantity),
        kcal: num(f.calories),
        date: parseLoggedAt(f.loggedAt),
      })),
    }
  })
}

/**
 * The number to show, starting from `from` when the page opens, so the day's
 * calories visibly come off the goal.
 */
function useCountFrom(from: number, value: number) {
  const [shown, setShown] = useState(from)
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(value))
    return () => cancelAnimationFrame(id)
  }, [value])
  return shown
}

/** Ids that appeared in the log since the previous load, so new entries can be highlighted. */
function useFreshIds(entries: Array<FoodEntry> | undefined) {
  const known = useRef<Set<number> | null>(null)
  const [fresh, setFresh] = useState<ReadonlySet<number>>(() => new Set())

  useEffect(() => {
    if (!entries) return
    const ids = new Set(entries.map((entry) => entry.id))
    const previous = known.current
    known.current = ids
    if (!previous) return
    const added = [...ids].filter((id) => !previous.has(id))
    if (added.length > 0) setFresh(new Set(added))
  }, [entries])

  return fresh
}

function RouteComponent() {
  const now = useNow()
  const foods = useFoodList()
  const me = useRequireAuth()
  const refreshFoods = useRefreshFoods()
  const [logOpen, setLogOpen] = useState(false)
  const [checkOpen, setCheckOpen] = useState(false)
  const [opening, setOpening] = useState<string | null>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const freshIds = useFreshIds(foods.data)
  const [FoodLog, loadFoodLog] = useLazyComponent(importFoodLog)
  const goalValue = num(me.data?.calorieGoal)
  const goal = goalValue > 0 ? goalValue : null
  const [ShouldIEatThis, loadShouldIEatThis] =
    useLazyComponent(importShouldIEatThis)

  const pageReady = foods.isSuccess && me.isSuccess
  useEffect(() => {
    if (!pageReady) return
    return whenIdle(() => {
      loadFoodLog().catch(() => {})
      loadShouldIEatThis().catch(() => {})
    })
  }, [pageReady, loadFoodLog, loadShouldIEatThis])

  const openPanel =
    (
      id: string,
      ready: boolean,
      load: (options: { reloadOnFailure: boolean }) => Promise<unknown>,
      setOpen: typeof setLogOpen,
    ) =>
    (event: MouseEvent<HTMLElement>) => {
      openerRef.current = event.currentTarget
      if (ready) {
        setOpen(true)
        return
      }
      setOpening(id)
      load({ reloadOnFailure: true })
        .then(() => setOpen(true))
        .catch(() => {})
        .finally(() => setOpening(null))
    }
  const openLog = (id: string) =>
    openPanel(id, !!FoodLog, loadFoodLog, setLogOpen)
  const openCheck = openPanel(
    'check',
    !!ShouldIEatThis,
    loadShouldIEatThis,
    setCheckOpen,
  )

  const removeFood = async (id: number) => {
    await api.food.delete(id)
    await refreshFoods()
  }

  const day = useMemo(() => {
    if (!now || !foods.data) return null
    const todayKey = localDayKey(now)
    const today: Array<FoodEntry> = []
    const otherDays = new Map<string, Array<FoodEntry>>()
    for (const food of foods.data) {
      const date = parseLoggedAt(food.loggedAt)
      const key = date ? localDayKey(date) : 'undated'
      if (key === todayKey) today.push(food)
      else otherDays.set(key, [...(otherDays.get(key) ?? []), food])
    }
    const sum = (field: keyof FoodEntry) =>
      today.reduce((s, f) => s + num(f[field]), 0)
    return {
      today,
      meals: groupMeals(today, goal),
      totals: {
        calories: sum('calories'),
        protein: sum('protein'),
        carbs: sum('carbs'),
        fat: sum('fat'),
        fiber: sumReported(today.map((f) => f.fiber)),
        sugar: sumReported(today.map((f) => f.sugar)),
      },
      otherDays: [...otherDays.entries()]
        .sort(([a], [b]) =>
          a === 'undated' ? 1 : b === 'undated' ? -1 : b.localeCompare(a),
        )
        .map(([key, entries]) => ({
          key,
          entries,
          meals: groupMeals(entries, goal),
        })),
    }
  }, [now, foods.data, goal])

  return (
    <>
      <Navbar />
      <main id="main-content" className="pt-(--shell-header-h) pb-10">
        {!now || foods.isPending ? (
          <DashboardSkeleton />
        ) : foods.isError || !day ? (
          <LoadError
            error={foods.error}
            retrying={foods.isFetching}
            onRetry={() => void foods.refetch()}
          />
        ) : (
          <>
            <Today
              now={now}
              goal={goal}
              foods={day.today}
              totals={day.totals}
              freshIds={freshIds}
              openLog={openLog}
              openCheck={openCheck}
              opening={opening}
            />

            <div className="container-page animate-page-in pt-10 md:pt-14">
              {day.meals.length > 0 ? (
                <MealWall count={day.meals.length}>
                  {day.meals.map((group) => (
                    <MealSection
                      key={group.meal}
                      meal={group.meal}
                      rows={group.rows}
                      totals={group.totals}
                      verdict={group.verdict}
                      onRemove={removeFood}
                      freshIds={freshIds}
                      wide={day.meals.length === 1}
                    />
                  ))}
                </MealWall>
              ) : null}

              {day.otherDays.map(({ key, entries, meals }) => {
                const sample = parseLoggedAt(entries[0].loggedAt)
                const heading =
                  key === 'undated' || !sample ? null : dayHeading(sample, now)
                return (
                  <section
                    key={key}
                    aria-labelledby={`day-${key}`}
                    className="mt-14 md:mt-20"
                  >
                    <h2 id={`day-${key}`} className="type-title text-ink">
                      {heading
                        ? `${heading.weekday}, ${heading.date}`
                        : 'Entries without a readable time'}
                    </h2>
                    <p className="type-body measure mt-3 text-ink-soft">
                      {heading
                        ? `These entries came back with today's log but are dated ${heading.weekday} ${heading.date}, so they aren't counted in today's total.`
                        : "These entries came back with today's log without a time Kalora can read, so they aren't counted in today's total."}
                    </p>
                    <MealWall count={meals.length} className="mt-7">
                      {meals.map((group) => (
                        <MealSection
                          key={group.meal}
                          meal={group.meal}
                          rows={group.rows}
                          totals={group.totals}
                          verdict={group.verdict}
                          onRemove={removeFood}
                          headingLevel="h3"
                          wide={meals.length === 1}
                        />
                      ))}
                    </MealWall>
                  </section>
                )
              })}

              <div className="mt-10 flex flex-col gap-3 md:flex-row md:items-baseline md:justify-between md:gap-10">
                {day.today.length > 0 || day.otherDays.length > 0 ? (
                  <NotesDisclaimer />
                ) : null}
                <AccountData />
              </div>
            </div>
          </>
        )}
      </main>

      {FoodLog ? (
        <FoodLog
          open={logOpen}
          onOpenChange={setLogOpen}
          onFoodAdded={refreshFoods}
          returnFocusRef={openerRef}
        />
      ) : null}
      {ShouldIEatThis ? (
        <ShouldIEatThis
          open={checkOpen}
          onOpenChange={setCheckOpen}
          onFoodLogged={refreshFoods}
          returnFocusRef={openerRef}
        />
      ) : null}
    </>
  )
}

type OpenPanel = (event: MouseEvent<HTMLElement>) => void

/** The top of the page: what is left, in the light of the hour. */
function Today({
  now,
  goal,
  foods,
  totals,
  freshIds,
  openLog,
  openCheck,
  opening,
}: {
  now: Date
  goal: number | null
  foods: Array<FoodEntry>
  totals: DayTotals
  freshIds: ReadonlySet<number>
  openLog: (id: string) => OpenPanel
  openCheck: OpenPanel
  opening: string | null
}) {
  const { weekday, date } = dayHeading(now, now)
  const light = lightAt(now.getHours())
  const dark = light === 'evening'
  const left = goal === null ? 0 : Math.round(goal - totals.calories)
  const value = useCountFrom(
    goal ?? 0,
    goal === null ? Math.round(totals.calories) : Math.abs(left),
  )

  const words = foods
    .map((food) => ({
      id: food.id,
      name: shortFoodName(food.foodName),
      kcal: num(food.calories),
      date: parseLoggedAt(food.loggedAt),
      fresh: freshIds.has(food.id),
    }))
    .sort((a, b) => (a.date?.getTime() ?? 0) - (b.date?.getTime() ?? 0))
  // The last logged food that has a photograph stands on the table.
  const food = words
    .map((w) => photographOf(w.name))
    .filter((n) => n !== undefined)
    .at(-1)

  const goalLink =
    goal === null ? (
      "Your account has no daily calorie goal, so there's nothing to compare against."
    ) : (
      <Link
        to="/how-it-works"
        hash="calorie-goal"
        className="underline decoration-1 underline-offset-4 hover:decoration-2"
      >
        How is this goal calculated?
      </Link>
    )

  return (
    <DayStage
      date={`${weekday}, ${date}`}
      light={light}
      food={food}
      value={value}
      unit={goal === null ? 'kcal' : left >= 0 ? 'left' : 'over'}
      goal={goal}
      totals={totals}
      words={words.map((w) => ({
        ...w,
        time: w.date ? formatTime(w.date) : 'No time',
      }))}
      arriving
      inner="container-page"
      goalLink={goalLink}
      actions={
        <>
          <Button
            onClick={openLog('header')}
            loading={opening === 'header'}
            className={dark ? ON_DARK.primary : undefined}
          >
            Log food
          </Button>
          <Button
            variant="outline"
            onClick={openCheck}
            loading={opening === 'check'}
            className={dark ? ON_DARK.secondary : undefined}
          >
            Check a food
          </Button>
        </>
      }
      empty={
        foods.length === 0 ? (
          <section aria-labelledby="empty-heading">
            <h2
              id="empty-heading"
              className="display text-[2.25rem] leading-none md:text-[2.75rem]"
            >
              Nothing logged yet today
            </h2>
            <p className="mt-3 max-w-[42ch] text-lg leading-normal">
              Log what you eat and it appears here in big letters, with the time
              and Kalora's note for each meal. {goalLink}
            </p>
            <Button
              className={cn('mt-5', dark && ON_DARK.primary)}
              onClick={openLog('empty')}
              loading={opening === 'empty'}
            >
              Log your first food
            </Button>
          </section>
        ) : undefined
      }
    />
  )
}

/** The stage before the log arrives: the same ground, the same places. */
function DashboardSkeleton() {
  const block = 'bg-ink/10 motion-safe:animate-pulse'
  return (
    <div aria-busy="true" aria-live="polite" className={LIGHTS.morning.wall}>
      <div className="container-page relative min-h-[36rem] pt-8">
        <p className="sr-only">Loading today's log…</p>
        <div aria-hidden="true">
          <div className={cn(block, 'h-7 w-52')} />
          <div
            className={cn(
              block,
              'mt-9 h-[min(20vw,9.5rem)] w-[min(38rem,80%)]',
            )}
          />
          <div className="mt-14 flex flex-wrap items-end gap-x-10 gap-y-6">
            <div className={cn(block, 'h-12 w-56')} />
            <div className={cn(block, 'h-16 w-72')} />
            <div className={cn(block, 'h-10 w-40')} />
          </div>
        </div>
        <SlowServerNotice waiting className="mt-10 text-ink" />
      </div>
    </div>
  )
}

function LoadError({
  error,
  retrying,
  onRetry,
}: {
  error: unknown
  retrying: boolean
  onRetry: () => void
}) {
  const signedOut = error instanceof ApiError && error.status === 401
  return (
    <section
      aria-labelledby="load-error-heading"
      className={LIGHTS.morning.wall}
    >
      <div className="container-page min-h-[36rem] animate-page-in pt-16 pb-20 md:pt-24">
        <h1 id="load-error-heading" className="type-display max-w-[14ch]">
          {signedOut ? "You're signed out" : "Couldn't load today's log"}
        </h1>
        <p className="mt-6 max-w-[44ch] text-xl leading-normal">
          {signedOut
            ? 'Log in to see and add to your log.'
            : 'Check your connection and try again. Nothing in your log has changed.'}
        </p>
        <div className="mt-8">
          {signedOut ? (
            <Link to="/login" className={buttonVariants()}>
              Log in
            </Link>
          ) : (
            <Button onClick={onRetry} loading={retrying}>
              Try again
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}
