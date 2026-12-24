import { useState } from 'react'
import { formatGrams, formatNumber, nutrientsFor } from '#/lib/nutrients'
import { cn } from '@/lib/utils'
import { Digits } from '../Digits'
import { Cutout, Slate } from './Cutout'
import { cutoutUrl, cutouts } from './cutouts'
import type { CutoutName } from './cutouts'
import { DAY_GOAL, ENTRIES, FOODS } from './data'

const MIN = 20

/** `width` is the food's share of the stage at its usual amount. */
const CHOICES: ReadonlyArray<{
  key: CutoutName
  max: number
  width: number
}> = [
  { key: 'burger', max: 440, width: 50 },
  { key: 'croissant', max: 240, width: 50 },
  { key: 'chicken', max: 400, width: 49 },
  { key: 'fries', max: 260, width: 56 },
  { key: 'avocado', max: 250, width: 34.5 },
]

const usual = (key: CutoutName) => ENTRIES.find((e) => e.key === key)!

/** "Should I eat this?" on the landing page, worked out by the app's own functions. */
export function CheckDemo() {
  const [key, setKey] = useState<CutoutName>('burger')
  const [grams, setGrams] = useState(usual('burger').grams)

  const choice = CHOICES.find((c) => c.key === key)!
  const { name, grams: usualGrams } = usual(key)
  const n = nutrientsFor(FOODS[key], grams)
  const kcal = formatNumber(n.calories)
  const share = Math.round((n.calories / DAY_GOAL) * 100)
  // A food twice as heavy is about 1.26 times as wide.
  const scale = Math.cbrt(grams / usualGrams)

  return (
    <section
      aria-labelledby="check-heading"
      className="relative overflow-x-clip bg-paper pt-14 pb-20 text-ink [--u:min(1vw,max(0.55rem,calc((100svh-var(--shell-header-h)-17rem)/50)),0.875rem)] md:pt-[calc(6*var(--u))] md:pb-[calc(8*var(--u))]"
    >
      <h2
        id="check-heading"
        data-reveal=""
        className="display container-page text-[min(24vw,7rem)] leading-[0.92] md:text-center md:text-[calc(12.7*var(--u))] md:leading-none md:whitespace-nowrap"
      >
        Should I <br className="md:hidden" />
        eat this?
      </h2>

      <div className="container-page relative mt-2 grid grid-cols-[auto_1fr] items-end md:mt-[calc(0.5*var(--u))] lg:grid-cols-[minmax(0,1fr)_calc(59.7*var(--u))_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <p className="col-span-2 max-w-[30ch] text-lg leading-[1.45] md:mx-auto md:text-center lg:col-span-1 lg:mx-0 lg:w-[19rem] lg:max-w-none lg:self-start lg:pt-[calc(1.8*var(--u))] lg:text-left lg:text-xl">
          Check a food before you eat it. Kalora shows what it adds and leaves
          the decision to you.
        </p>

        {/* The food can outgrow the stage and rise in front of the headline. */}
        <div className="pointer-events-none relative col-span-2 mx-auto mt-6 aspect-[860/448] w-full max-w-[34rem] lg:col-span-1 lg:row-span-2 lg:mt-0 lg:max-w-none">
          <Slate
            sizes="(min-width: 64rem) 60vw, 100vw"
            className="absolute inset-x-0 bottom-0"
          />
          {CHOICES.map((c) => (
            <div
              key={c.key}
              hidden={c.key !== key}
              className="absolute bottom-[8%] left-1/2 origin-bottom -translate-x-1/2 motion:animate-serve"
              style={{ width: `${c.width}%` }}
            >
              <div
                className="origin-bottom"
                style={{
                  transform: `scale(${c.key === key ? scale.toFixed(4) : 1})`,
                }}
              >
                <Cutout
                  name={c.key}
                  className="pointer-events-auto food-lift"
                  shadow={0.75}
                  sizes="(min-width: 64rem) 34vw, 60vw"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 lg:col-start-1 lg:row-start-2 lg:mt-0 lg:self-center lg:pt-[calc(4*var(--u))]">
          <p className="flex items-baseline text-[min(17vw,4.5rem)] leading-none lg:text-[calc(8.2*var(--u))]">
            <Digits value={String(grams)} />
            <span className="display ml-[0.18em]">g</span>
          </p>
          <p className="mt-1.5 font-medium lg:text-xl">{name}</p>
        </div>
        <div className="mt-3 text-right whitespace-nowrap lg:relative lg:z-10 lg:whitespace-normal xl:w-max xl:whitespace-nowrap lg:justify-self-end lg:col-start-3 lg:row-start-2 lg:mt-0 lg:self-center lg:pt-[calc(4*var(--u))]">
          <p className="text-[min(17vw,4.5rem)] leading-none lg:text-[calc(8.2*var(--u))]">
            <Digits value={kcal} className="-mr-[0.05em]" />
          </p>
          <p className="mt-1.5 font-medium lg:text-xl">
            kcal, {share}% of a {formatNumber(DAY_GOAL)} kcal day
          </p>
        </div>
      </div>

      <div className="container-page">
        <div className="mx-auto mt-5 max-w-[calc(58*var(--u))] max-md:max-w-none md:mt-7">
          <label htmlFor="demo-grams" className="sr-only">
            Amount of {name.toLowerCase()} in grams
          </label>
          <input
            id="demo-grams"
            type="range"
            min={MIN}
            max={choice.max}
            value={grams}
            onChange={(e) => setGrams(Number(e.target.value))}
            aria-valuetext={`${grams} grams, ${kcal} kcal`}
            className="amount-range"
          />
          <div className="mt-1 flex justify-between gap-4 text-[0.9375rem] text-ink-soft tabular-nums">
            <span aria-hidden="true">{MIN} g</span>
            <span className="text-center">Drag to change the amount.</span>
            <span aria-hidden="true">{choice.max} g</span>
          </div>
        </div>

        <p className="mt-5 text-lg leading-snug font-medium tabular-nums md:text-center md:text-[1.375rem]">
          {formatGrams(n.protein)} g protein, {formatGrams(n.carbs)} g carbs,{' '}
          {formatGrams(n.fat)} g fat, {formatGrams(n.fiber ?? 0)} g fiber,{' '}
          {formatGrams(n.sugar ?? 0)} g sugar
        </p>

        <fieldset className="mt-7 min-w-0">
          <legend className="sr-only">Choose a food</legend>
          <div className="flex flex-wrap gap-1 md:justify-center md:gap-2">
            {CHOICES.map((c) => (
              <label
                key={c.key}
                className={cn(
                  'group/pick flex h-13 cursor-pointer items-center gap-2 pr-2.5 pl-2 font-medium transition-[background-color,scale] duration-150 ease-soft select-none hover:bg-paper-deep active:scale-[0.97] has-checked:bg-leaf has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ring md:h-16 md:gap-3 md:pr-5 md:pl-3.5 md:text-[1.0625rem]',
                )}
              >
                <input
                  type="radio"
                  name="demo-food"
                  value={c.key}
                  checked={c.key === key}
                  onChange={() => {
                    setKey(c.key)
                    setGrams(usual(c.key).grams)
                  }}
                  className="sr-only"
                />
                <img
                  src={cutoutUrl(`${c.key}-thumb.webp`)}
                  alt=""
                  width={cutouts[c.key].width}
                  height={cutouts[c.key].height}
                  loading="lazy"
                  className="h-8 w-auto transition-transform duration-500 ease-spring group-hover/pick:-translate-y-1.5 group-hover/pick:-rotate-6 md:h-11"
                />
                {usual(c.key).name}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </section>
  )
}
