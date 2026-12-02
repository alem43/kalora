import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import Navbar from './Navbar'
import logoImage from '../images/logo_image.webp'
import logoText from '../images/logo_text.webp'
import { LandingPhoto } from './landing/LandingPhoto'
import { avocado, burger, croissant, fries } from './landing/photos'
import { useAuth } from '#/hooks/useAuth'
import { formatNumber } from '#/lib/nutrients'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/*
 * Every number on this page is an example worked out the way the app does it:
 * USDA values per 100 g, scaled to the amount and rounded to whole units.
 */
const DAY_TARGET = 2100

type DayRow = { time: string; name: string; g: number; kcal: number }

const DAY: ReadonlyArray<{ meal: string; rows: ReadonlyArray<DayRow> }> = [
  {
    meal: 'Breakfast',
    rows: [{ time: '8:10 AM', name: 'Croissants, butter', g: 60, kcal: 244 }],
  },
  {
    meal: 'Lunch',
    rows: [
      {
        time: '1:05 PM',
        name: 'Chicken, breast, roasted',
        g: 180,
        kcal: 297,
      },
      { time: '1:05 PM', name: 'French fries, fast food', g: 137, kcal: 427 },
    ],
  },
  {
    meal: 'Snack',
    rows: [{ time: '4:30 PM', name: 'Avocados, raw', g: 100, kcal: 160 }],
  },
]

const DAY_TOTAL = DAY.flatMap((m) => m.rows).reduce((s, r) => s + r.kcal, 0)

const FRIES_PORTIONS = [
  { size: 'Small', g: 71, kcal: 222 },
  { size: 'Medium', g: 137, kcal: 427 },
  { size: 'Large', g: 173, kcal: 540 },
] as const

const FRIES_MEDIUM = [
  ['Protein', 5],
  ['Carbs', 57],
  ['Fat', 20],
  ['Fiber', 5],
  ['Sugar', 0],
] as const

const PAIR = [
  {
    name: 'Croissants, butter',
    g: 60,
    kcal: 244,
    rows: [
      ['Protein', 5],
      ['Carbs', 27],
      ['Fat', 13],
      ['Fiber', 2],
      ['Sugar', 7],
    ],
    mark: 'Sugar',
  },
  {
    name: 'Avocados, raw',
    g: 100,
    kcal: 160,
    rows: [
      ['Protein', 2],
      ['Carbs', 9],
      ['Fat', 15],
      ['Fiber', 7],
      ['Sugar', 1],
    ],
    mark: 'Fat',
  },
] as const

const PATTERNS = [
  'Late-evening calories',
  'Low-protein breakfasts',
  'Weekend calories',
] as const

const section = 'py-[clamp(5.5rem,3rem+6vw,9.5rem)]'
const grid12 = 'grid grid-cols-1 md:grid-cols-12 md:gap-x-10'
const heroHeight =
  'min-h-[max(40rem,calc(100svh-var(--shell-header-h)))] md:min-h-[max(42rem,calc(100svh-var(--shell-header-h)))]'

const onDarkPrimary = cn(
  buttonVariants(),
  'border-paper bg-paper text-ink hover:border-leaf hover:bg-leaf hover:text-ink focus-visible:outline-leaf',
)
const onDarkSecondary = cn(
  buttonVariants({ variant: 'outline' }),
  'border-paper/60 text-paper hover:border-paper hover:bg-paper hover:text-ink focus-visible:outline-leaf',
)

function Actions({ dark = false }: { dark?: boolean }) {
  const { data: user } = useAuth()
  const primary = dark ? onDarkPrimary : buttonVariants()
  const secondary = dark
    ? onDarkSecondary
    : buttonVariants({ variant: 'outline' })
  return (
    <div className="flex flex-wrap gap-3 max-sm:[&>a]:flex-1">
      {user ? (
        <Link to="/dashboard" className={primary}>
          Go to today
        </Link>
      ) : (
        <>
          <Link to="/register" className={primary}>
            Create an account
          </Link>
          <Link to="/login" className={secondary}>
            Log in
          </Link>
        </>
      )}
    </div>
  )
}

function Grade({ className }: { className?: string }) {
  return (
    <>
      <div
        aria-hidden="true"
        className={cn('photo-grade absolute inset-0', className)}
      />
      <div aria-hidden="true" className="grain absolute inset-0 z-[1]" />
    </>
  )
}

function Hero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className={cn(
        'relative isolate overflow-hidden bg-[#0a0706] text-paper',
        heroHeight,
      )}
    >
      <LandingPhoto
        photo={burger}
        priority
        decorative
        sizes="(min-width: 64rem) 62vw, 100vw"
        mobileSizes="100vw"
        className="absolute inset-0 size-full object-cover object-[50%_58%] lg:inset-auto lg:right-[-4%] lg:bottom-[-4%] lg:h-auto lg:w-[62%] lg:[mask-composite:intersect] lg:[mask-image:linear-gradient(90deg,transparent,#000_30%),linear-gradient(180deg,transparent,#000_25%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[1] bg-[linear-gradient(180deg,rgb(10_7_6/0.7)_0%,rgb(10_7_6/0.15)_34%,rgb(10_7_6/0)_52%,rgb(10_7_6/0.8)_100%)] lg:bg-[linear-gradient(180deg,rgb(10_7_6/0.45)_0%,rgb(10_7_6/0)_36%,rgb(10_7_6/0)_64%,rgb(10_7_6/0.55)_100%)]"
      />

      <div
        className={cn(
          'relative z-10 container-page flex flex-col justify-between pt-9 pb-7 md:pt-14 md:pb-12',
          heroHeight,
        )}
      >
        <h1
          id="hero-heading"
          className="[text-shadow:0_1px_24px_rgb(0_0_0/0.35)] max-w-[16ch] font-serif text-[clamp(3.25rem,0.9rem+6.6vw,8.25rem)] leading-[0.9] tracking-[-0.02em] md:max-w-none"
        >
          <span className="block animate-page-in">Enjoy your food.</span>
          <span className="block animate-page-in text-paper/60 [animation-delay:90ms]">
            Understand it.
          </span>
          <span className="block animate-page-in text-leaf [animation-delay:180ms]">
            Make it fit <span className="whitespace-nowrap">your goals.</span>
          </span>
        </h1>

        <div className="mt-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="animate-page-in [animation-delay:260ms]">
            <p className="max-w-[31ch] text-[1.125rem] [text-shadow:0_1px_16px_rgb(0_0_0/0.45)] leading-[1.45] text-paper/90 md:text-[1.25rem]">
              Kalora logs what you eat with its time, grams and calories, so the
              food you love fits the goals you set.
            </p>
            <div className="mt-6">
              <Actions dark />
            </div>
          </div>
          <p className="hidden text-right text-[0.9375rem] [text-shadow:0_1px_16px_rgb(0_0_0/0.45)] leading-[1.6] text-paper/70 md:block">
            Burger, fries, croissant or avocado.
            <span className="block text-paper">
              Every food is logged the same way.
            </span>
          </p>
        </div>
      </div>
    </section>
  )
}

function OneDay() {
  const left = DAY_TARGET - DAY_TOTAL
  return (
    <section aria-labelledby="day-heading" className={cn('bg-paper', section)}>
      <div className="container-page">
        <p className="max-w-[19ch] text-[clamp(2rem,1rem+3vw,4.25rem)] leading-[1.06] font-medium tracking-[-0.04em] text-ink">
          Kalora doesn't sort food into good and bad.{' '}
          <span className="text-ink-muted">
            It shows you what's on the plate and how it fits your day.
          </span>
        </p>

        <div className={cn(grid12, 'mt-16 md:mt-28')}>
          <div className="md:col-span-4">
            <h2
              id="day-heading"
              className="text-[clamp(1.625rem,1rem+1vw,2.125rem)] leading-[1.15] font-semibold tracking-[-0.025em]"
            >
              One day, logged.
            </h2>
            <p className="type-lead mt-3 max-w-[32ch] text-ink-soft">
              Every food with its time, grams and calories, against the daily
              target from your profile.
            </p>
            <p className="mt-6 max-w-[34ch] text-[0.9375rem] text-ink-muted">
              Example day. Values are worked out from standard nutrition data
              per 100 g.
            </p>
          </div>

          <div className="mt-12 tabular-nums md:col-span-7 md:col-start-6 md:mt-0">
            <p className="type-numeral -ml-[0.05em] text-ink">
              {formatNumber(DAY_TOTAL)}
            </p>
            <p className="mt-5 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-lg text-ink-soft md:text-xl">
              <span>of {formatNumber(DAY_TARGET)} kcal</span>
              <span className="font-semibold text-ink">
                {formatNumber(left)} left
              </span>
            </p>
            <div aria-hidden="true" className="mt-5 h-1.5 max-w-xl bg-hairline">
              <div
                className="h-full bg-leaf"
                style={{ width: `${(DAY_TOTAL / DAY_TARGET) * 100}%` }}
              />
            </div>

            <div className="mt-10">
              {DAY.map((m) => (
                <div key={m.meal} className="border-t border-hairline py-5">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="type-heading text-ink">{m.meal}</h3>
                    <p className="text-base text-ink-soft">
                      {formatNumber(m.rows.reduce((s, r) => s + r.kcal, 0))}{' '}
                      kcal
                    </p>
                  </div>
                  <ul className="mt-2">
                    {m.rows.map((r) => (
                      <li
                        key={r.name}
                        className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-baseline gap-x-3 py-1.5 md:grid-cols-[4.75rem_minmax(0,1fr)_4rem_4rem]"
                      >
                        <span className="text-[0.9375rem] whitespace-nowrap text-ink-soft">
                          {r.time}
                        </span>
                        <span className="text-base text-ink">
                          {r.name}
                          <span className="block text-[0.9375rem] text-ink-soft md:hidden">
                            {r.g} g
                          </span>
                        </span>
                        <span className="hidden text-right text-[0.9375rem] text-ink-soft md:block">
                          {r.g} g
                        </span>
                        <span className="text-right text-base font-semibold text-ink">
                          {formatNumber(r.kcal)}
                          <span className="sr-only"> kcal</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function ShouldIEatThis() {
  return (
    <section
      aria-labelledby="check-heading"
      className="relative isolate overflow-hidden bg-ink-deep text-paper md:flex md:min-h-[56rem] md:items-center"
    >
      <LandingPhoto
        photo={fries}
        decorative
        sizes="100vw"
        mobileSizes="100vw"
        className="absolute inset-x-0 top-0 h-[26rem] w-full object-cover object-[62%_50%] md:inset-0 md:h-full md:object-[50%_50%]"
      />
      <Grade />
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[1] bg-[linear-gradient(180deg,rgb(15_42_27/0)_0,rgb(15_42_27/0)_13rem,var(--ink-deep)_26rem)] md:bg-[linear-gradient(90deg,rgb(15_42_27/0.94)_0%,rgb(15_42_27/0.78)_34%,rgb(15_42_27/0)_60%)]"
      />

      <div className="relative z-10 container-page pt-[21rem] pb-20 md:w-full md:py-24">
        <div className="max-w-[33rem]">
          <h2
            id="check-heading"
            className="font-serif text-[clamp(3.75rem,1rem+6vw,8rem)] leading-[0.9] tracking-[-0.02em]"
          >
            Should I<br />
            eat this?
          </h2>
          <p className="type-lead mt-6 max-w-[34ch] text-paper/80">
            Check a food before you eat it. Choose the amount and the meal to
            see what it adds. Nothing is saved unless you log it.
          </p>

          <figure className="mt-12 border-t border-paper/40 pt-4 tabular-nums md:mt-14">
            <figcaption className="flex justify-between gap-4 text-base text-paper/75">
              <span className="font-semibold text-paper">
                French fries, fast food
              </span>
              <span>137 g · Lunch</span>
            </figcaption>
            <p className="mt-4 text-[clamp(5rem,2rem+5vw,8.25rem)] leading-[0.9] font-light tracking-[-0.055em]">
              427
              <span className="ml-2.5 text-xl font-normal tracking-normal text-paper/70">
                kcal
              </span>
            </p>
            <dl className="mt-6 grid grid-cols-3 gap-x-6 gap-y-4 sm:grid-cols-5">
              {FRIES_MEDIUM.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[0.9375rem] text-paper/70">{label}</dt>
                  <dd className="text-2xl tracking-[-0.02em]">
                    {value}
                    <span className="text-[0.9375rem] tracking-normal text-paper/70">
                      {' '}
                      g
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-7 text-[0.9375rem] text-paper/70">
              The decision stays yours.
            </p>
          </figure>
        </div>
      </div>
    </section>
  )
}

function Portions() {
  const max = FRIES_PORTIONS[FRIES_PORTIONS.length - 1].kcal
  return (
    <section
      aria-labelledby="portion-heading"
      className={cn('bg-paper', section)}
    >
      <div className="container-page">
        <div className={cn(grid12, 'md:items-end')}>
          <h2
            id="portion-heading"
            className="font-serif text-[clamp(3.5rem,1rem+5.6vw,8rem)] leading-[0.92] tracking-[-0.02em] md:col-span-7"
          >
            Same fries.
            <br />
            Your portion.
          </h2>
          <p className="type-lead mt-6 max-w-[36ch] text-ink-soft md:col-span-4 md:col-start-9 md:mt-0">
            Kalora doesn't ask you to give anything up. It shows what each
            amount adds, so you can choose the one that fits.
          </p>
        </div>

        <ul className="mt-14 border-t border-ink tabular-nums md:mt-20">
          {FRIES_PORTIONS.map((p) => {
            const share = (p.kcal / max) * 100
            const full = share === 100
            return (
              <li
                key={p.size}
                className="grid grid-cols-1 gap-3 border-b border-hairline py-5 md:grid-cols-[12.5rem_minmax(0,1fr)] md:items-center md:gap-8 md:py-6"
              >
                <p className="flex items-baseline gap-3 md:block">
                  <span className="block text-[clamp(2.75rem,2rem+1.2vw,3.5rem)] leading-[0.95] font-light tracking-[-0.05em]">
                    {p.kcal}
                  </span>
                  <span className="text-[0.9375rem] text-ink-soft">
                    kcal · {p.g} g
                  </span>
                </p>
                <div aria-hidden="true" className="relative h-10 md:h-14">
                  <div
                    className={cn(
                      'absolute inset-y-0 left-0',
                      p.size === 'Medium' ? 'bg-ink' : 'bg-leaf',
                    )}
                    style={{ width: `${share}%` }}
                  />
                  <span
                    className={cn(
                      'absolute top-1/2 -translate-y-1/2 text-base whitespace-nowrap',
                      full ? 'right-4 text-ink' : 'text-ink-soft',
                    )}
                    style={
                      full ? undefined : { left: `calc(${share}% + 1rem)` }
                    }
                  >
                    {p.size}
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
        <p className="mt-5 max-w-[60ch] text-[0.9375rem] text-ink-soft">
          French fries, fast food: small, medium and large servings. Bars are
          drawn to scale.
        </p>
      </div>
    </section>
  )
}

function BothCount() {
  return (
    <section
      aria-labelledby="pair-heading"
      className="relative isolate overflow-hidden bg-ink-deep text-paper"
    >
      <div className="relative grid h-[clamp(34rem,78svh,48rem)] grid-cols-2">
        <figure className="relative overflow-hidden">
          <LandingPhoto
            photo={croissant}
            sizes="50vw"
            className="absolute inset-0 size-full object-cover object-[50%_60%]"
          />
          <figcaption className="absolute bottom-6 left-[clamp(1.25rem,0.5rem+3vw,3rem)] z-10 border-t border-paper/45 pt-3 pr-6 text-[0.875rem] leading-[1.5] text-paper/75 tabular-nums md:bottom-10 md:min-w-60 md:text-[0.9375rem]">
            <span className="block text-[0.9375rem] font-medium text-paper md:text-base">
              Croissants, butter
            </span>
            60 g · 244 kcal
          </figcaption>
        </figure>
        <figure className="relative overflow-hidden">
          <LandingPhoto
            photo={avocado}
            sizes="50vw"
            className="absolute inset-0 size-full object-cover object-[50%_30%]"
          />
          <figcaption className="absolute right-[clamp(1.25rem,0.5rem+3vw,3rem)] bottom-6 z-10 border-t border-paper/45 pt-3 pl-6 text-right text-[0.875rem] leading-[1.5] text-paper/75 tabular-nums md:bottom-10 md:min-w-60 md:text-[0.9375rem]">
            <span className="block text-[0.9375rem] font-medium text-paper md:text-base">
              Avocados, raw
            </span>
            100 g · 160 kcal
          </figcaption>
        </figure>
        <Grade />
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[1] bg-[linear-gradient(180deg,rgb(15_42_27/0.7),rgb(15_42_27/0)_40%,rgb(15_42_27/0)_62%,rgb(15_42_27/0.8))]"
        />
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-1/2 z-[2] w-px bg-paper/25"
        />
        <h2
          id="pair-heading"
          className="absolute inset-x-0 top-10 z-10 text-center font-serif text-[clamp(4.5rem,1rem+8.4vw,11rem)] leading-[0.86] tracking-[-0.02em] md:top-16"
        >
          Both count.
        </h2>
      </div>

      <div className="relative z-10 container-page pt-16 pb-24 md:pt-24 md:pb-36">
        <p className="mx-auto max-w-[22ch] text-center text-[clamp(1.625rem,1rem+2vw,3.25rem)] leading-[1.12] font-medium tracking-[-0.035em]">
          Neither is a mistake.{' '}
          <span className="text-paper/55">
            The avocado has more fat, the croissant more sugar. Kalora just
            shows you.
          </span>
        </p>

        <div className="relative mt-14 grid grid-cols-2 tabular-nums before:absolute before:inset-y-0 before:left-1/2 before:w-px before:bg-paper/30 md:mt-24">
          {PAIR.map((food, i) => (
            <div
              key={food.name}
              className={cn(
                'min-w-0',
                i === 0 ? 'pr-4 md:pr-16' : 'pl-4 md:pl-16',
              )}
            >
              <h3 className="text-[0.9375rem] font-semibold md:text-lg">
                {food.name}
                <span className="block font-normal text-paper/70 md:ml-2.5 md:inline">
                  {food.g} g
                </span>
              </h3>
              <p className="mt-4 text-[clamp(4.25rem,1.5rem+9vw,15rem)] leading-[0.8] font-light tracking-[-0.06em]">
                {food.kcal}
                <span className="mt-2 block text-[0.9375rem] font-normal tracking-normal text-paper/70 md:mt-0 md:ml-2.5 md:inline md:text-xl">
                  kcal
                </span>
              </p>
              <dl className="mt-8 md:mt-10">
                {food.rows.map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-baseline gap-2 py-2.5 text-[0.9375rem] after:order-2 after:flex-1 after:-translate-y-1 after:border-b after:border-dotted after:border-paper/35 md:gap-3 md:text-lg"
                  >
                    <dt className="order-1">{label}</dt>
                    <dd
                      className={cn(
                        'order-3 font-medium',
                        label === food.mark &&
                          '-mr-1.5 bg-leaf px-1.5 text-ink',
                      )}
                    >
                      {value} g
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
        <p className="mx-auto mt-12 max-w-[46ch] text-center text-[0.9375rem] text-paper/70">
          Search any food, enter the grams, and Kalora works out the rest for
          exactly that amount.
        </p>
      </div>
    </section>
  )
}

function Quote({
  children,
  meal,
  label,
}: {
  children: ReactNode
  meal: string
  label: string
}) {
  return (
    <figure className="py-9 md:py-10">
      <blockquote className="max-w-[15ch] font-serif text-[clamp(2.25rem,1rem+2.6vw,3.75rem)] leading-none tracking-[-0.015em]">
        {children}
      </blockquote>
      <figcaption className="mt-5 text-[0.9375rem] text-ink-soft">
        <span className="mr-2.5 font-semibold text-ink">{meal}</span>
        {label}
      </figcaption>
    </figure>
  )
}

function NotesAndInsights() {
  return (
    <section
      aria-labelledby="notes-heading"
      className={cn('bg-paper', section)}
    >
      <div className="container-page">
        <div className={grid12}>
          <h2
            id="notes-heading"
            className="text-[clamp(1.75rem,1.2rem+1.2vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.028em] md:col-span-5"
          >
            Every meal gets a note.
          </h2>
          <p className="type-lead mt-4 text-ink-soft md:col-span-5 md:col-start-7 md:mt-0 md:self-end">
            Simple rules look at protein, fiber, sugar, calories and the time of
            day, and say what they see in plain words.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 border-t border-ink md:mt-18 md:grid-cols-2 md:gap-x-10">
          <Quote meal="Lunch" label="Going well">
            “32 g of protein. Studies link meals with about 25–30 g of protein
            to feeling full for longer.”
          </Quote>
          <div className="border-t border-hairline md:border-t-0 md:border-l md:pl-10">
            <Quote meal="Breakfast" label="Worth noting">
              “3 g of fiber. Adults are advised to eat about 25 g a day.
              Vegetables, fruit, beans and whole grains add the most.”
            </Quote>
          </div>
        </div>

        <div
          className={cn(
            grid12,
            'mt-18 items-start border-t border-ink pt-7 md:mt-28',
          )}
        >
          <div className="md:col-span-4">
            <h3 className="text-2xl font-semibold tracking-[-0.02em]">
              Insights
            </h3>
            <p className="mt-2.5 max-w-[34ch] text-ink-soft">
              After five entries, Kalora looks back through your log for three
              patterns. General guidance, not medical advice.
            </p>
          </div>
          <ul className="mt-6 md:col-span-7 md:col-start-6 md:mt-0">
            {PATTERNS.map((pattern) => (
              <li
                key={pattern}
                className="border-b border-hairline py-4 text-[clamp(1.3125rem,1rem+0.8vw,1.875rem)] font-medium tracking-[-0.025em] first:pt-0"
              >
                {pattern}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

function Closing() {
  return (
    <section
      aria-labelledby="closing-heading"
      className={cn(
        'relative isolate overflow-hidden bg-ink text-paper',
        section,
      )}
    >
      <div aria-hidden="true" className="grain absolute inset-0 -z-10" />
      <div className="relative z-10 container-page">
        <h2
          id="closing-heading"
          className="font-serif text-[clamp(4rem,1rem+7vw,9.25rem)] leading-[0.9] tracking-[-0.02em]"
        >
          Start with <span className="text-leaf">today.</span>
        </h2>
        <div className="mt-10 flex flex-col gap-8 md:mt-12 md:flex-row md:items-end md:justify-between">
          <p className="max-w-[40ch] text-[1.0625rem] text-paper/75">
            Log your first meal, whatever it is. Your daily target comes from
            your profile.
          </p>
          <Actions dark />
        </div>
      </div>
    </section>
  )
}

function Footer() {
  const link =
    'underline-offset-4 decoration-1 hover:underline focus-visible:underline'
  return (
    <footer className="border-t border-hairline bg-paper py-8">
      <div className="container-page flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 text-[0.9375rem] text-ink-soft">
          <span className="flex items-center gap-2.5">
            <img
              src={logoImage}
              alt=""
              aria-hidden="true"
              width={120}
              height={155}
              className="h-7 w-auto"
            />
            <img
              src={logoText}
              alt="Kalora"
              width={330}
              height={129}
              className="h-4 w-auto"
            />
          </span>
          <span>
            © {new Date().getFullYear()} Kalora · Notes are general guidance,
            not medical advice.
          </span>
        </div>
        <nav
          aria-label="Footer"
          className="flex gap-6 text-[0.9375rem] text-ink"
        >
          <a href="mailto:begunicalem6@gmail.com" className={link}>
            Support
          </a>
          <Link to="/terms" className={link}>
            Terms
          </Link>
          <Link to="/privacy" className={link}>
            Privacy
          </Link>
        </nav>
      </div>
    </footer>
  )
}

const HomePage = () => (
  <>
    <Navbar />
    <main id="main-content" className="pt-(--shell-header-h)">
      <Hero />
      <OneDay />
      <ShouldIEatThis />
      <Portions />
      <BothCount />
      <NotesAndInsights />
      <Closing />
    </main>
    <Footer />
  </>
)

export default HomePage
