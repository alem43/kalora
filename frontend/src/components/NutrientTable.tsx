import type { NutrientTotals } from '#/lib/nutrients'
import { formatNumber } from '#/lib/nutrients'
import { ReportedGrams } from '#/components/ReportedGrams'

export function NutrientTable({
  values,
  caption,
}: {
  values: NutrientTotals
  caption: string
}) {
  const rows = [
    ['Protein', values.protein],
    ['Carbs', values.carbs],
    ['Fat', values.fat],
    ['Fiber', values.fiber],
    ['Sugar', values.sugar],
  ] as const
  return (
    <figure>
      <figcaption className="type-caption text-ink-soft">{caption}</figcaption>
      <p className="mt-1 text-5xl leading-none font-[330] tracking-[-0.04em] text-ink">
        {formatNumber(values.calories)}
        <span className="ml-2 text-lg font-normal tracking-normal text-ink-soft">
          kcal
        </span>
      </p>
      <dl className="mt-5 grid grid-cols-3 gap-x-4 gap-y-4 sm:grid-cols-5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-col">
            <dt className="text-[0.9375rem] text-ink-muted">{label}</dt>
            <dd className="mt-0.5 text-xl tracking-[-0.01em] whitespace-nowrap text-ink tabular-nums">
              <ReportedGrams
                value={value}
                unit={
                  <span className="text-[0.9375rem] tracking-normal text-ink-muted">
                    {' '}
                    g
                  </span>
                }
              />
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  )
}

export default NutrientTable
