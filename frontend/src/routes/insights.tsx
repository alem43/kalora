import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import Navbar from '#/components/Navbar'
import { api, type InsightsResponse } from '#/lib/api'

export const Route = createFileRoute('/insights')({
  component: RouteComponent,
})

type Pattern = InsightsResponse['patterns'][number]

const ICON_PATHS = {
  moon: 'M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z',
  sunrise:
    'M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z',
  calendar:
    'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  bolt: 'M13 10V3L4 14h7v7l9-11h-7z',
}

const PATTERN_META: Record<
  string,
  { icon: keyof typeof ICON_PATHS; onTrack: string }
> = {
  late_calories: { icon: 'moon', onTrack: 'No late-night eating spike.' },
  low_breakfast_protein: {
    icon: 'sunrise',
    onTrack: 'Breakfast protein is on target.',
  },
  weekend_calories: {
    icon: 'calendar',
    onTrack: 'Weekend intake matches weekdays.',
  },
}

function Icon({ name }: { name: keyof typeof ICON_PATHS }) {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={ICON_PATHS[name]} />
    </svg>
  )
}

function PatternRow({ pattern }: { pattern: Pattern }) {
  const meta = PATTERN_META[pattern.id]
  const detected = pattern.detected
  return (
    <li className="flex gap-4 px-5 py-5 sm:px-6">
      <span
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
          detected ? 'bg-pit-soft text-pit' : 'bg-leaf-soft text-pine'
        }`}
      >
        <Icon name={meta?.icon ?? 'bolt'} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {detected
            ? pattern.message
            : (meta?.onTrack ?? 'No deviations detected.')}
        </p>
        <p className="mt-1 text-sm text-muted">{pattern.detail}</p>
      </div>
      <span
        className={`h-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
          detected ? 'bg-pit-soft text-pit' : 'bg-leaf-soft text-pine'
        }`}
      >
        {detected ? 'Worth a look' : 'On track'}
      </span>
    </li>
  )
}

function SkeletonRows() {
  return (
    <ul
      className="divide-y divide-line rounded-2xl border border-line bg-surface"
      aria-hidden="true"
    >
      {[0, 1, 2].map((i) => (
        <li key={i} className="flex gap-4 px-6 py-5 motion-safe:animate-pulse">
          <div className="h-5 w-5 rounded bg-line" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-2/3 rounded bg-line" />
            <div className="h-3 w-1/2 rounded bg-line" />
          </div>
        </li>
      ))}
    </ul>
  )
}

function RouteComponent() {
  const [data, setData] = useState<InsightsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    setLoading(true)
    setError(false)
    api.food
      .insights()
      .then(setData)
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [attempt])

  const totalLogs = data?.dataRange.totalLogs ?? 0
  const hasEnoughData = totalLogs >= 5
  const detectedCount = data?.patterns.filter((p) => p.detected).length ?? 0

  return (
    <div className="min-h-screen pb-24">
      <Navbar />
      <main className="mx-auto max-w-2xl px-6 pt-32">
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Insights</h1>
        <p className="mt-1 text-muted">
          Patterns in your last 30 days of meals.
        </p>

        <div className="mt-8">
          {loading ? (
            <SkeletonRows />
          ) : error ? (
            <div
              role="alert"
              className="rounded-2xl border border-error/20 bg-error-soft p-6"
            >
              <p className="font-semibold text-error">
                Couldn't load your insights.
              </p>
              <button
                onClick={() => setAttempt((n) => n + 1)}
                className="mt-3 text-sm font-medium text-error underline underline-offset-4"
              >
                Try again
              </button>
            </div>
          ) : !hasEnoughData ? (
            <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
              <p className="font-semibold">Log 5 meals to see patterns.</p>
              <p className="mt-1 text-sm text-muted">
                {totalLogs} of 5 meals logged so far.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-3 flex items-baseline justify-between text-sm text-muted">
                <p>
                  {detectedCount === 0
                    ? 'No patterns need attention.'
                    : `${detectedCount} pattern${detectedCount === 1 ? '' : 's'} worth a look.`}
                </p>
                <p>{totalLogs} meals logged</p>
              </div>
              <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
                {data!.patterns.map((pattern) => (
                  <PatternRow key={pattern.id} pattern={pattern} />
                ))}
              </ul>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
