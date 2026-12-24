import { formatGrams, formatNumber } from '#/lib/nutrients'
import { Cutout } from './Cutout'
import type { CutoutName } from './cutouts'
import { ENTRIES } from './data'

function Facts({ food, className }: { food: CutoutName; className?: string }) {
  const { name, grams, nutrients } = ENTRIES.find((e) => e.key === food)!
  return (
    <div className={className}>
      <h3 className="display text-[1.875rem] leading-none md:text-[clamp(2rem,3vw,2.75rem)]">
        {name}
      </h3>
      <p className="mt-2 leading-[1.45] font-medium tabular-nums md:text-lg lg:text-xl">
        {grams} g, {formatNumber(nutrients.calories)} kcal
        <br />
        <span className="whitespace-nowrap">
          {formatGrams(nutrients.fat)} g fat,
        </span>{' '}
        <span className="whitespace-nowrap">
          {formatGrams(nutrients.sugar ?? 0)} g sugar
        </span>
      </p>
    </div>
  )
}

/**
 * Both foods overlap the edges of the section: the avocado stands up into the
 * demo above, the croissant lies across the start of the app section below.
 */
export function BothCount() {
  return (
    <section
      aria-labelledby="pair-heading"
      className="relative z-10 bg-leaf text-ink [--u:min(1vw,max(0.55rem,calc((100svh-var(--shell-header-h))/70)),0.95rem)]"
    >
      <div className="relative mx-auto h-[56rem] max-w-[30rem] md:h-[calc(68*var(--u))] md:max-w-[calc(100*var(--u))]">
        <h2 id="pair-heading" className="display leading-[0.9]">
          <span className="absolute top-10 left-3.5 text-[min(45vw,13rem)] md:top-[calc(3.2*var(--u))] md:left-[calc(5.3*var(--u))] md:text-[calc(25.8*var(--u))]">
            Both{' '}
          </span>
          <span className="absolute top-[31rem] right-3.5 text-[min(33.4vw,10rem)] md:top-[calc(38.9*var(--u))] md:right-[calc(5.3*var(--u))] md:text-[calc(25.8*var(--u))]">
            count.
          </span>
        </h2>

        <Cutout
          name="avocado"
          shadow={0.55}
          sizes="(min-width: 48rem) 42vw, 70vw"
          className="food-lift absolute right-[-2%] bottom-[calc(100%-31.5rem)] w-[min(69vw,20rem)] md:right-auto md:bottom-[calc(100%-40.4*var(--u))] md:left-[calc(57*var(--u))] md:w-[calc(41.6*var(--u))]"
        />
        <Facts
          food="avocado"
          className="absolute top-[19rem] left-5 max-md:max-w-[7rem] md:top-[calc(31*var(--u))] md:left-[calc(36*var(--u))]"
        />

        <Cutout
          name="croissant"
          shadow={0.6}
          sizes="(min-width: 48rem) 54vw, 100vw"
          className="food-lift absolute bottom-[4.5rem] left-[-6%] w-[min(100vw,30rem)] md:bottom-[calc(-9*var(--u))] md:left-[calc(-12*var(--u))] md:w-[calc(54*var(--u))]"
        />
        <Facts
          food="croissant"
          className="absolute top-[40.5rem] right-5 max-md:hidden md:top-[calc(31*var(--u))] md:right-auto md:left-[calc(6.1*var(--u))]"
        />
        <p className="absolute bottom-5 left-5 font-medium tabular-nums md:hidden">
          <span className="display mr-2 text-[1.75rem] leading-none">
            Croissant
          </span>
          60 g, 244 kcal
          <span className="block">13 g fat, 6.8 g sugar</span>
        </p>

        <p className="absolute top-[calc(62.3*var(--u))] right-[calc(6.1*var(--u))] text-[max(1rem,calc(1.5*var(--u)))] font-medium max-lg:hidden">
          The avocado has more fat, the croissant more sugar. Kalora writes down
          both.
        </p>
      </div>
    </section>
  )
}
