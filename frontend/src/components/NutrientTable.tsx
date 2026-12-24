import { formatGrams, formatNumber } from '#/lib/nutrients'
import type { NutrientTotals } from '#/lib/nutrients'

/** Calories and nutrients of one food at the entered amount. */
export function NutrientTable({
  values,
  caption,
}: {
  values: NutrientTotals
  caption: string
}) {
  const reported = (value: number | null, name: string) =>
    value === null ? `${name} not reported` : `${formatGrams(value)} g ${name}`
  return (
    <div className="bg-leaf px-5 pt-4 pb-5 text-ink tabular-nums">
      <p className="font-medium">{caption}</p>
      <p className="display mt-1 text-[4rem] leading-none">
        {formatNumber(values.calories)} kcal
      </p>
      <p className="mt-2 text-lg leading-snug">
        {[
          reported(values.protein, 'protein'),
          reported(values.carbs, 'carbs'),
          reported(values.fat, 'fat'),
          reported(values.fiber, 'fiber'),
          reported(values.sugar, 'sugar'),
        ].join(', ')}
      </p>
    </div>
  )
}

export default NutrientTable
