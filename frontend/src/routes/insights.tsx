import type { ReactNode } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import type { InsightsResponse } from '#/lib/api'
import { ApiError, api } from '#/lib/api'
import Navbar from '#/components/Navbar'
import { Cutout } from '#/components/landing/Cutout'
import type { CutoutName } from '#/components/landing/cutouts'
import { useRequireAuth } from '#/hooks/useAuth'
import { SlowServerNotice } from '#/components/SlowServerNotice'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/insights')({
  head: () => ({ meta: [{ title: 'Insights · Kalora' }] }),
  component: RouteComponent,
})

type Pattern = InsightsResponse['patterns'][number]

const MIN_LOGS = 5

const PATTERN_NAMES: Record<string, string> = {
  late_calories: 'Late-evening calories',
  low_breakfast_protein: 'Low-protein breakfasts',
  weekend_calories: 'Weekend calories',
}

const NUMBER_WORDS = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
]

const word = (n: number) => NUMBER_WORDS[n] ?? String(n)
const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function patternName(pattern: Pattern) {
  return (
    PATTERN_NAMES[pattern.id] ??
    capitalise(pattern.id.replace(/[_-]+/g, ' ').trim())
  )
}

function summarize(detected: number, total: number) {
  if (total === 1)
    return detected === 1
      ? 'This pattern showed up.'
      : "This pattern didn't show up."
  if (detected === 0) return `None of the ${word(total)} patterns showed up.`
  if (detected === total) return `All ${word(total)} patterns showed up.`
  return `${capitalise(word(detected))} of ${word(total)} patterns showed up.`
}

function RouteComponent() {
  const auth = useRequireAuth()
  const signedOut = auth.error instanceof ApiError && auth.error.status === 401
  const insights = useQuery({
    queryKey: ['food', 'insights'],
    queryFn: api.food.insights,
    enabled: !signedOut,
    retry: 1,
  })

  return (
    <>
      <Navbar />
      <main
        id="main-content"
        className="flex min-h-svh flex-col bg-noon-deep pt-(--shell-header-h) text-ink"
      >
        {insights.isPending ? (
          <InsightsSkeleton />
        ) : insights.isError ? (
          <InsightsError
            retrying={insights.isFetching}
            onRetry={() => void insights.refetch()}
          />
        ) : (
          <InsightsContent data={insights.data} />
        )}
      </main>
    </>
  )
}

/** What stands for each pattern: the meal it is about. */
const PATTERN_FOOD: Record<string, CutoutName> = {
  late_calories: 'burger',
  low_breakfast_protein: 'croissant',
  weekend_calories: 'fries',
}

/** Widths that give every food the same weight on the shelf. */
const FOOD_WIDTH: Record<CutoutName, string> = {
  burger: 'w-[19rem]',
  croissant: 'w-[24rem]',
  fries: 'w-[21rem]',
  chicken: 'w-[20rem]',
  avocado: 'w-[13rem]',
}

/** The first foods stand here one by one until there is enough to compare. */
const FIRST_FIVE: ReadonlyArray<CutoutName> = [
  'croissant',
  'chicken',
  'fries',
  'avocado',
  'burger',
]

/** The wall with the headline, above the shelf. */
function Wall({ meta, title }: { meta: string; title: string }) {
  return (
    <header className="bg-noon">
      <div className="container-page pt-8 pb-6 md:pt-10">
        <p className="font-medium tabular-nums md:text-lg">{meta}</p>
        <h1 className="display mt-3 animate-line-in text-[clamp(3rem,1.6rem+4.8vw,5.8rem)] leading-[0.98] text-balance">
          {title}
        </h1>
      </div>
    </header>
  )
}

function Shelf({ children }: { children: ReactNode }) {
  return <div className="container-page grow pb-10">{children}</div>
}

function InsightsContent({ data }: { data: InsightsResponse }) {
  const { days, totalLogs } = data.dataRange
  const entries = `${totalLogs} ${totalLogs === 1 ? 'entry' : 'entries'}`

  if (totalLogs < MIN_LOGS) return <NotEnough days={days} logged={totalLogs} />

  // What showed up comes first and stands larger.
  const patterns = [
    ...data.patterns.filter((p) => p.detected),
    ...data.patterns.filter((p) => !p.detected),
  ]
  const detected = patterns.filter((p) => p.detected).length

  return (
    <>
      <Wall
        meta={`Insights, last ${days} days, ${entries} logged`}
        title={
          patterns.length > 0
            ? summarize(detected, patterns.length)
            : 'No patterns to show yet.'
        }
      />
      {/* Half of every food stands on the wall, half on the shelf. */}
      <div className="grow bg-[linear-gradient(var(--noon)_9rem,var(--noon-deep)_9rem)] max-lg:bg-none">
        <Shelf>
          <ul className="flex flex-col gap-x-14 lg:flex-row">
            {patterns.map((pattern, i) => (
              <PatternItem
                key={pattern.id}
                pattern={pattern}
                days={days}
                order={i}
                quiet={detected > 0 && !pattern.detected}
              />
            ))}
          </ul>
          <p className="mt-6 text-[0.9375rem] lg:mt-14">
            Patterns are general guidance, not medical advice.{' '}
            <Link
              to="/terms"
              hash="informational-disclaimer"
              className="link-inline"
            >
              Read the disclaimer
            </Link>
          </p>
        </Shelf>
      </div>
    </>
  )
}

function PatternItem({
  pattern,
  days,
  order,
  quiet,
}: {
  pattern: Pattern
  days: number
  order: number
  /** Not seen, while others were: smaller and further back. */
  quiet: boolean
}) {
  const food = PATTERN_FOOD[pattern.id] ?? 'avocado'
  return (
    <li
      className={cn(
        // Below the wide layout every food has a stretch of shelf of its own.
        'min-w-0 max-lg:mx-[calc(50%-50vw)] max-lg:bg-[linear-gradient(var(--noon)_7rem,var(--noon-deep)_7rem)] max-lg:px-[calc(50vw-50%)] max-lg:pb-10',
        quiet ? 'lg:flex-[2_1_0]' : 'lg:flex-[3_1_0]',
      )}
    >
      <div className="flex h-40 items-end lg:h-[16.5rem]">
        <div
          className="max-w-full animate-serve"
          style={{ animationDelay: `${200 + order * 160}ms` }}
        >
          <Cutout
            name={food}
            decorative
            loading="eager"
            sizes="24rem"
            shadow={0.85}
            className={cn(
              'max-w-full origin-bottom-left max-lg:w-[13rem]',
              food === 'avocado' && 'max-lg:w-[7rem]',
              quiet
                ? 'w-[11rem] max-lg:w-[8rem]'
                : cn(FOOD_WIDTH[food], 'max-lg:w-[13rem]'),
            )}
          />
        </div>
      </div>
      <h2
        className={cn(
          'display mt-7 lg:mt-12',
          quiet
            ? 'text-[2rem] leading-[1.02]'
            : 'max-w-[11ch] text-[2.75rem] leading-[1.02] lg:text-[clamp(2.75rem,3.6vw,3.25rem)] lg:leading-[1.02]',
        )}
      >
        {patternName(pattern)}
      </h2>
      <p className="mt-3 font-semibold">
        {pattern.detected
          ? 'Seen in your log'
          : `Not seen in the last ${days} days`}
      </p>
      {pattern.detected ? (
        <p className="mt-2 max-w-[34ch] text-xl leading-snug">
          {pattern.message}
        </p>
      ) : null}
      <p className="mt-1.5 max-w-[42ch] leading-snug">{pattern.detail}</p>
    </li>
  )
}

/** Fewer than five entries: one food per entry, and an empty place for each still to come. */
function NotEnough({ days, logged }: { days: number; logged: number }) {
  const missing = MIN_LOGS - logged
  return (
    <>
      <Wall
        meta={`Insights, ${logged} of ${MIN_LOGS} entries logged`}
        title={
          logged === 0
            ? 'Five foods and patterns appear.'
            : `${capitalise(word(missing))} more and patterns appear.`
        }
      />
      <div className="grow bg-[linear-gradient(var(--noon)_4.5rem,var(--noon-deep)_4.5rem)] md:bg-[linear-gradient(var(--noon)_7rem,var(--noon-deep)_7rem)]">
        <Shelf>
          <ol
            aria-hidden="true"
            className="grid grid-cols-5 items-end gap-x-3 md:h-[13rem] md:gap-x-10 max-md:h-28"
          >
            {FIRST_FIVE.map((food, i) => (
              <li key={food} className="flex justify-center">
                {i < logged ? (
                  <div
                    className={cn(
                      'w-full animate-serve',
                      food === 'avocado' && 'w-[62%]',
                    )}
                    style={{ animationDelay: `${200 + i * 130}ms` }}
                  >
                    <Cutout
                      name={food}
                      decorative
                      loading="eager"
                      sizes="(min-width: 48rem) 15rem, 18vw"
                      shadow={0.85}
                    />
                  </div>
                ) : (
                  <span className="mb-[-0.4rem] block h-3 w-4/5 rounded-[50%] bg-leaf-ink/25 md:h-5" />
                )}
              </li>
            ))}
          </ol>
          <h2 className="display mt-12 text-[2.25rem] leading-none md:mt-16 md:text-[2.75rem]">
            Not enough entries yet
          </h2>
          <p className="mt-3 max-w-[46ch] text-lg leading-normal">
            Patterns appear once you have logged at least {MIN_LOGS} foods in
            the last {days} days.
          </p>
          <Link to="/dashboard" className={cn(buttonVariants(), 'mt-6')}>
            Go to today
          </Link>
        </Shelf>
      </div>
    </>
  )
}

function InsightsSkeleton() {
  const block = 'bg-ink/10 motion-safe:animate-pulse'
  return (
    <div aria-busy="true" aria-live="polite" className="grow bg-noon">
      <div className="container-page pt-8 md:pt-10">
        <p className="sr-only">Loading your insights…</p>
        <div aria-hidden="true">
          <div className={cn(block, 'h-7 w-64')} />
          <div
            className={cn(
              block,
              'mt-5 h-[min(14vw,5.5rem)] w-[min(60rem,95%)]',
            )}
          />
          <div className="mt-24 grid gap-x-14 gap-y-10 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className={cn(block, 'h-40')} />
            ))}
          </div>
        </div>
        <SlowServerNotice waiting className="mt-10 text-ink" />
      </div>
    </div>
  )
}

function InsightsError({
  retrying,
  onRetry,
}: {
  retrying: boolean
  onRetry: () => void
}) {
  return (
    <section aria-label="Insights" className="grow bg-noon">
      <div className="container-page animate-page-in pt-16 pb-20 md:pt-24">
        <h1 className="type-display max-w-[14ch]">
          Couldn't load your insights
        </h1>
        <p className="mt-6 max-w-[44ch] text-xl leading-normal">
          Check your connection and try again.
        </p>
        <Button className="mt-8" onClick={onRetry} loading={retrying}>
          Try again
        </Button>
      </div>
    </section>
  )
}
