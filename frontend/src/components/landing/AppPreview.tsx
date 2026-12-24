import { formatNumber } from '#/lib/nutrients'
import { DayStage } from '../day/DayStage'
import { MealColumn } from '../day/MealColumn'
import { MealNotes } from '../MealNotes'
import { Cutout } from './Cutout'
import {
  DAY_GOAL,
  DAY_INSIGHTS,
  DAY_LEFT,
  DAY_TOTALS,
  ENTRIES,
  MEALS,
} from './data'
import { Button } from '@/components/ui/button'

/** The dashboard's own components, filled with the example day. */
function Dashboard() {
  return (
    <div className="bg-paper text-ink">
      <DayStage
        date="Your day so far"
        headingLevel="h3"
        headline={`${DAY_LEFT} left`}
        goal={DAY_GOAL}
        totals={DAY_TOTALS}
        words={ENTRIES.map((e) => ({
          id: e.key,
          name: e.listName,
          kcal: e.nutrients.calories,
          time: e.time,
        }))}
        actions={
          <>
            <Button>Log food</Button>
            <Button variant="outline">Check a food</Button>
          </>
        }
      />
      <div className="@container">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,19rem),1fr))] gap-x-11 gap-y-11 px-5 py-9 @3xl:px-12 @3xl:py-13">
          {MEALS.map((m) => (
            <MealColumn
              key={m.meal}
              headingLevel="h4"
              title={m.meal.charAt(0).toUpperCase() + m.meal.slice(1)}
              kcal={m.totals.calories}
              entries={m.entries.map((e) => ({
                id: e.key,
                name: e.description,
                kcal: e.nutrients.calories,
                grams: e.grams,
                time: e.time,
              }))}
              notes={<MealNotes verdict={m.verdict} />}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function InsightsPhone() {
  return (
    <div className="h-full bg-paper-deep px-5 py-8 text-ink">
      <p className="text-[0.9375rem]">Last 30 days, 5 entries logged</p>
      <h3 className="display mt-3 text-[2.5rem] leading-[1.02]">
        None of the three patterns showed up.
      </h3>
      <ul className="mt-6 space-y-5">
        {DAY_INSIGHTS.map((pattern) => (
          <li key={pattern.name}>
            <p className="text-[1.0625rem] font-semibold">{pattern.name}</p>
            <p className="mt-0.5 text-[0.9375rem] leading-snug text-ink-soft">
              {pattern.detail}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function AppPreview() {
  return (
    <section
      aria-labelledby="app-heading"
      className="relative overflow-hidden bg-noon text-ink"
    >
      <div className="container-page">
        <div
          data-reveal=""
          className="pt-14 md:ml-auto md:max-w-[52rem] md:pt-[max(7rem,min(14vw,13rem))] md:text-right lg:pt-28"
        >
          <h2
            id="app-heading"
            className="display text-[min(14.4vw,4rem)] leading-none md:text-[clamp(4rem,6.4vw,5.75rem)]"
          >
            This is the app, <br className="max-md:hidden" />
            with that day in it.
          </h2>
          <p className="mt-5 max-w-[44ch] text-[1.0625rem] leading-[1.45] md:ml-auto md:text-xl">
            The bigger the word, the more calories it had. Every meal gets a
            note, and patterns show up once you have five entries.
          </p>
        </div>

        {/* A picture of the app: nothing in it can be pressed or focused. */}
        <div
          role="img"
          data-reveal=""
          data-reveal-parts=""
          aria-label={`Kalora's dashboard with the example day: ${DAY_LEFT} kcal left of ${formatNumber(DAY_GOAL)}, five foods with their times and calories, and a note for each meal. Beside it, the insights page on a phone.`}
          className="relative mt-10 md:mt-12"
        >
          <div inert aria-hidden="true" className="xl:pr-[17.5rem]">
            <div className="max-xl:h-[62rem] max-xl:overflow-hidden max-md:mx-auto max-md:h-[56rem] max-md:max-w-[24rem] max-md:rounded-t-[2.75rem] max-md:border-[0.625rem] max-md:border-b-0 max-md:border-night">
              <Dashboard />
            </div>
            <div className="absolute top-[13rem] right-0 hidden h-[42rem] w-[20rem] overflow-hidden rounded-[2.875rem] border-[0.625rem] border-night xl:block">
              <InsightsPhone />
            </div>
            <Cutout
              name="fries"
              decorative
              shadow={0.8}
              sizes="27rem"
              className="absolute top-[50.5rem] right-[-3rem] hidden w-[26.5rem] xl:block"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
