import { useEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import AccountData from '#/components/AccountData'
import Goal, { MacroList } from '#/components/Goal'
import Navbar from '#/components/Navbar'
import { DayLine } from '#/components/DayLine'
import { MealSection } from '#/components/MealSection'
import type { MealRow, MealTotals } from '#/components/MealSection'
import { NotesDisclaimer } from '#/components/MealNotes'
import { SlowServerNotice } from '#/components/SlowServerNotice'
import { api, ApiError } from '#/lib/api'
import { generateMealVerdict } from '#/lib/verdicts'
import { sumReported } from '#/lib/nutrients'
import type { MealCategory } from '#/lib/verdicts'
import { dayHeading, localDayKey, parseLoggedAt } from '#/lib/day'
import { useFoodList, useRefreshFoods } from '#/hooks/useTodayFoods'
import { useRequireAuth } from '#/hooks/useAuth'
import { useLazyComponent, whenIdle } from '#/hooks/useLazyComponent'
import type { FoodEntry } from '#/hooks/useTodayFoods'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/dashboard')({
  component: RouteComponent,
})

const MEAL_ORDER = ['breakfast', 'lunch', 'dinner', 'snack']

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

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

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
        <div className="container-page">
          {!now || foods.isPending ? (
            <DashboardSkeleton />
          ) : foods.isError || !day ? (
            <LoadError
              error={foods.error}
              retrying={foods.isFetching}
              onRetry={() => void foods.refetch()}
            />
          ) : (
            <div className="animate-page-in">
              <div className="grid grid-cols-1 pt-10 pb-10 md:grid-cols-12 md:gap-x-10 md:pt-14 md:pb-12 xl:gap-x-16">
                <h1 className="type-title text-ink md:col-span-7 md:row-start-1 md:self-end">
                  {dayHeading(now, now).weekday}, {dayHeading(now, now).date}
                </h1>

                <div className="order-3 grid grid-cols-2 gap-3 pt-8 md:order-none md:col-span-5 md:col-start-8 md:row-start-1 md:flex md:items-end md:justify-end md:self-end md:pt-0">
                  <Button
                    onClick={openLog('header')}
                    loading={opening === 'header'}
                  >
                    Log food
                  </Button>
                  <Button
                    variant="outline"
                    onClick={openCheck}
                    loading={opening === 'check'}
                  >
                    Check a food
                  </Button>
                </div>

                <div className="order-2 pt-8 md:order-none md:col-span-12 md:row-start-2 md:pt-10 xl:col-span-7">
                  <Goal total={day.totals.calories} goal={goal} />
                </div>

                <div className="order-4 pt-10 md:order-none md:col-span-12 md:row-start-3 xl:col-span-5 xl:col-start-8 xl:row-start-2 xl:self-end xl:pt-0">
                  <MacroList
                    protein={day.totals.protein}
                    carbs={day.totals.carbs}
                    fat={day.totals.fat}
                    fiber={day.totals.fiber}
                    sugar={day.totals.sugar}
                  />
                </div>
              </div>

              {day.today.length === 0 ? (
                <section
                  aria-labelledby="empty-heading"
                  className="border-t border-ink py-12 md:py-16"
                >
                  <h2 id="empty-heading" className="type-heading text-ink">
                    Nothing logged yet today
                  </h2>
                  <p className="type-lead measure mt-3 text-ink-soft">
                    Log what you eat and it appears here, on a line through the
                    day and grouped by meal, with Kalora's notes for each meal.
                  </p>
                  <Button
                    className="mt-8"
                    onClick={openLog('empty')}
                    loading={opening === 'empty'}
                  >
                    Log your first food
                  </Button>
                </section>
              ) : (
                <>
                  <DayLine
                    now={now}
                    entries={day.today.flatMap((f) => {
                      const date = parseLoggedAt(f.loggedAt)
                      return date
                        ? [
                            {
                              id: f.id,
                              name: f.foodName,
                              kcal: num(f.calories),
                              date,
                            },
                          ]
                        : []
                    })}
                  />
                  <MealGrid>
                    {day.meals.map((group) => (
                      <MealSection
                        key={group.meal}
                        title={capitalise(group.meal)}
                        rows={group.rows}
                        totals={group.totals}
                        verdict={group.verdict}
                        onRemove={removeFood}
                        freshIds={freshIds}
                      />
                    ))}
                  </MealGrid>
                </>
              )}

              {day.otherDays.map(({ key, entries, meals }) => {
                const sample = parseLoggedAt(entries[0].loggedAt)
                const heading =
                  key === 'undated' || !sample ? null : dayHeading(sample, now)
                return (
                  <section
                    key={key}
                    aria-labelledby={`day-${key}`}
                    className="mt-4 border-t border-ink pt-10 md:pt-12"
                  >
                    <h2 id={`day-${key}`} className="type-heading text-ink">
                      {heading
                        ? `${heading.weekday}, ${heading.date}`
                        : 'Entries without a readable time'}
                    </h2>
                    <p className="type-body measure mt-2 text-ink-soft">
                      {heading
                        ? `These entries came back with today's log but are dated ${heading.weekday} ${heading.date}, so they aren't counted in today's total.`
                        : "These entries came back with today's log without a time Kalora can read, so they aren't counted in today's total."}
                    </p>
                    <MealGrid className="mt-10 border-t-0 pt-0 md:pt-0">
                      {meals.map((group) => (
                        <MealSection
                          key={group.meal}
                          title={capitalise(group.meal)}
                          rows={group.rows}
                          totals={group.totals}
                          verdict={group.verdict}
                          onRemove={removeFood}
                          headingLevel="h3"
                        />
                      ))}
                    </MealGrid>
                  </section>
                )
              })}

              <div className="mt-8 flex flex-col gap-3 border-t border-hairline pt-6 md:flex-row md:items-baseline md:justify-between md:gap-10">
                {day.today.length > 0 || day.otherDays.length > 0 ? (
                  <NotesDisclaimer />
                ) : null}
                <AccountData />
              </div>
            </div>
          )}
        </div>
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

function MealGrid({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('border-t border-ink pt-10 md:pt-12', className)}>
      <div className="grid max-w-3xl grid-cols-1 gap-12 md:gap-14 xl:max-w-none xl:grid-cols-2 xl:gap-x-16">
        {children}
      </div>
    </div>
  )
}

function DashboardSkeleton() {
  const block = 'bg-ink/8 motion-safe:animate-pulse'
  return (
    <div aria-busy="true" aria-live="polite">
      <p className="sr-only">Loading today's log…</p>
      <SlowServerNotice waiting className="pt-6" />
      <div aria-hidden="true">
        <div className="pt-10 md:pt-14">
          <div
            className={cn(
              block,
              'h-[clamp(2.375rem,1.9rem+1.5vw,3.375rem)] w-[min(26rem,80%)]',
            )}
          />
        </div>
        <div className="grid pt-8 pb-10 md:pt-10 md:pb-12 xl:grid-cols-12 xl:gap-x-16">
          <div className="xl:col-span-7">
            <div
              className={cn(
                block,
                'h-[clamp(4.5rem,2.5rem+7vw,8.75rem)] w-[min(30rem,75%)]',
              )}
            />
            <div className={cn(block, 'mt-5 h-6 w-56')} />
            <div className={cn(block, 'mt-5 h-1.5 max-w-xl')} />
          </div>
          <div className="mt-10 grid grid-cols-3 gap-4 sm:grid-cols-5 xl:col-span-5 xl:mt-0 xl:self-end">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className={cn(block, 'h-14')} />
            ))}
          </div>
        </div>
        <div className="border-t border-ink pt-10 pb-12">
          <div className={cn(block, 'h-16 w-full')} />
        </div>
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
      className="grid gap-6 py-16 md:grid-cols-12 md:gap-10 md:py-24"
    >
      <h1 id="load-error-heading" className="type-title text-ink md:col-span-6">
        {signedOut ? "You're signed out" : "Couldn't load today's log"}
      </h1>
      <div className="md:col-span-6 md:pt-3">
        <p className="type-lead measure text-ink-soft">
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
