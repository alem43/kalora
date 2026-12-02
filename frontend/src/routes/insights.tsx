import { Link, createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import type { InsightsResponse } from '#/lib/api'
import { ApiError, api } from '#/lib/api'
import Navbar from '#/components/Navbar'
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
      ? 'This pattern showed up in your log.'
      : "This pattern didn't show up in your log."
  if (detected === 0)
    return `None of the ${word(total)} patterns showed up in your log.`
  if (detected === total)
    return `All ${word(total)} patterns showed up in your log.`
  return `${capitalise(word(detected))} of ${word(total)} patterns showed up in your log.`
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
      <main id="main-content" className="pt-(--shell-header-h) pb-10">
        <div className="container-page">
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
        </div>
      </main>
    </>
  )
}

function InsightsContent({ data }: { data: InsightsResponse }) {
  const { days, totalLogs } = data.dataRange
  const entries = `${totalLogs} ${totalLogs === 1 ? 'entry' : 'entries'}`

  if (totalLogs < MIN_LOGS) {
    return (
      <div className="animate-page-in">
        <Header />
        <section
          aria-labelledby="not-enough-heading"
          className="border-t border-ink pt-8 pb-12 md:pt-10 md:pb-16"
        >
          <div className="max-w-xl">
            <h2 id="not-enough-heading" className="type-heading text-ink">
              Not enough entries yet
            </h2>
            <p className="type-lead mt-3 text-ink-soft">
              Patterns appear once you have logged at least {MIN_LOGS} foods in
              the last {days} days.
            </p>
            <div
              aria-hidden="true"
              className="mt-7 grid max-w-90 grid-cols-5 gap-1.5"
            >
              {Array.from({ length: MIN_LOGS }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    'h-1.5',
                    i < totalLogs ? 'bg-leaf' : 'bg-hairline',
                  )}
                />
              ))}
            </div>
            <p className="mt-3 text-base text-ink-soft tabular-nums">
              {Math.min(totalLogs, MIN_LOGS)} of {MIN_LOGS} entries logged
            </p>
            <Link to="/dashboard" className={cn(buttonVariants(), 'mt-8')}>
              Go to today
            </Link>
          </div>
        </section>
      </div>
    )
  }

  const detected = data.patterns.filter((p) => p.detected)
  const notDetected = data.patterns.filter((p) => !p.detected)

  return (
    <div className="animate-page-in">
      <Header
        meta={`Last ${days} days · ${entries} logged`}
        summary={
          data.patterns.length > 0
            ? summarize(detected.length, data.patterns.length)
            : 'No patterns to show yet.'
        }
      />

      {detected.length > 0 ? (
        <section aria-label="Patterns found" className="border-t border-ink">
          {detected.map((pattern) => (
            <article
              key={pattern.id}
              className="grid gap-y-3 py-8 not-first:border-t not-first:border-hairline md:grid-cols-12 md:gap-x-10 md:pt-10 md:pb-12"
            >
              <div className="md:col-span-4">
                <h2 className="type-heading text-ink">
                  {patternName(pattern)}
                </h2>
                <p className="mt-2 flex items-center gap-2.5 text-[0.9375rem] font-medium text-ink">
                  <span aria-hidden="true" className="size-2.5 bg-ink" />
                  Seen in your log
                </p>
              </div>
              <div className="max-w-[60ch] md:col-span-7 md:col-start-6">
                <p className="text-[clamp(1.1875rem,1.05rem+0.4vw,1.375rem)] leading-snug tracking-[-0.01em] text-ink">
                  {pattern.message}
                </p>
                <p className="mt-1.5 text-[0.9375rem] text-ink-soft">
                  {pattern.detail}
                </p>
              </div>
            </article>
          ))}
        </section>
      ) : null}

      {notDetected.length > 0 ? (
        <section
          aria-labelledby="not-detected-heading"
          className={cn(
            'pt-8 pb-10',
            detected.length > 0
              ? 'border-t border-hairline'
              : 'border-t border-ink',
          )}
        >
          <h2
            id="not-detected-heading"
            className="mb-3 text-base font-semibold text-ink"
          >
            Not detected in the last {days} days
          </h2>
          <ul>
            {notDetected.map((pattern) => (
              <li
                key={pattern.id}
                className="grid gap-y-0.5 py-2.5 md:grid-cols-12 md:items-baseline md:gap-x-10 md:py-2"
              >
                <span className="text-[1.0625rem] text-ink md:col-span-4">
                  {patternName(pattern)}
                </span>
                <span className="text-[0.9375rem] text-ink-soft md:col-span-7 md:col-start-6">
                  {pattern.detail}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="border-t border-hairline pt-6 text-[0.9375rem] text-ink-soft">
        Patterns are general guidance, not medical advice.{' '}
        <Link
          to="/terms"
          hash="informational-disclaimer"
          className="link-inline"
        >
          Read the disclaimer
        </Link>
      </p>
    </div>
  )
}

function Header({ meta, summary }: { meta?: string; summary?: string }) {
  return (
    <header className="grid gap-y-3 pt-8 pb-8 md:grid-cols-12 md:items-end md:gap-x-10 md:pt-14 md:pb-12">
      <h1 className="type-title text-ink md:col-span-7">Insights</h1>
      {meta ? (
        <p className="text-base text-ink-soft tabular-nums md:col-span-5 md:justify-self-end md:text-right">
          {meta}
        </p>
      ) : null}
      {summary ? (
        <p className="mt-3 text-[clamp(1.25rem,1.1rem+0.6vw,1.625rem)] leading-[1.35] tracking-[-0.01em] text-ink md:col-span-8 md:mt-6">
          {summary}
        </p>
      ) : null}
    </header>
  )
}

function InsightsSkeleton() {
  const block = 'bg-ink/8 motion-safe:animate-pulse'
  return (
    <div aria-busy="true" aria-live="polite">
      <p className="sr-only">Loading your insights…</p>
      <SlowServerNotice waiting className="pt-6" />
      <div aria-hidden="true">
        <div className="pt-8 pb-8 md:pt-14 md:pb-12">
          <div className={cn(block, 'h-12 w-56')} />
          <div className={cn(block, 'mt-6 h-7 w-[min(32rem,90%)]')} />
        </div>
        <div className="border-t border-ink py-10">
          <div className={cn(block, 'h-24 w-full')} />
        </div>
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
    <div className="animate-page-in">
      <Header />
      <section
        aria-labelledby="insights-error-heading"
        className="border-t border-ink pt-8 pb-12 md:pt-10"
      >
        <h2 id="insights-error-heading" className="type-heading text-ink">
          Couldn't load your insights
        </h2>
        <p className="type-lead mt-3 text-ink-soft">
          Check your connection and try again.
        </p>
        <Button className="mt-8" onClick={onRetry} loading={retrying}>
          Try again
        </Button>
      </section>
    </div>
  )
}
