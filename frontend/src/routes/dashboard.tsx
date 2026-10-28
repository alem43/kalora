import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import FoodLog from '#/components/FoodLog'
import AccountData from '#/components/AccountData'
import Goal from '#/components/Goal'
import Navbar from '#/components/Navbar'
import ShouldIEatThis from '#/components/ShouldIEatThis'
import { DayDial } from '#/components/DayDial'

export const Route = createFileRoute('/dashboard')({
  component: RouteComponent,
})

function RouteComponent() {
  const [refreshKey, setRefreshKey] = useState(0)
  const handleRefresh = () => setRefreshKey((prev) => prev + 1)

  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="min-h-screen pb-24">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl px-6 pt-32 lg:px-8">
        <header className="mb-8">
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            Today
          </h1>
          <p className="mt-1 text-muted">{today}</p>
        </header>

        <section className="overflow-hidden rounded-2xl border border-line bg-surface">
          <Goal key={`goal-${refreshKey}`} refreshKey={refreshKey} />
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <section
            aria-labelledby="check-heading"
            className="relative overflow-hidden rounded-2xl bg-skin p-6 text-white sm:p-8 lg:col-span-5"
          >
            <DayDial
              bare
              className="pointer-events-none absolute -right-24 -top-24 w-72 opacity-[0.14]"
            />
            <div className="relative">
              <h2
                id="check-heading"
                className="font-display text-2xl font-semibold tracking-tight"
              >
                Should I eat this?
              </h2>
              <p className="mt-1.5 max-w-xs text-sm text-white/70">
                Check a food against your goal before you log it.
              </p>
              <div className="mt-6 rounded-xl bg-white/10 p-1">
                <ShouldIEatThis onFoodLogged={handleRefresh} />
              </div>
            </div>
          </section>

          <section
            aria-labelledby="log-heading"
            className="rounded-2xl border border-line bg-surface p-6 sm:p-8 lg:col-span-7"
          >
            <h2
              id="log-heading"
              className="font-display text-2xl font-semibold tracking-tight"
            >
              Food log
            </h2>
            <div className="mt-5">
              <FoodLog
                key={`log-${refreshKey}`}
                refreshKey={refreshKey}
                onFoodAdded={handleRefresh}
              />
            </div>
          </section>
        </div>

        <AccountData />
      </main>
    </div>
  )
}
