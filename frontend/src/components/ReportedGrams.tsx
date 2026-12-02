import type { ReactNode } from 'react'
import { formatGrams } from '#/lib/nutrients'

/**
 * Grams of a nutrient USDA does not report for every food: "—" when no food
 * reports it, "≥ 4.2" when only some do, the plain value otherwise.
 */
export function ReportedGrams({
  value,
  complete = true,
  unit,
}: {
  value: number | null
  complete?: boolean
  unit: ReactNode
}) {
  if (value === null) {
    return (
      <span className="text-ink-muted">
        <span aria-hidden="true">—</span>
        <span className="sr-only">Not reported</span>
      </span>
    )
  }
  return (
    <span title={complete ? undefined : 'Not reported for every food'}>
      {complete ? null : (
        <>
          <span aria-hidden="true">≥ </span>
          <span className="sr-only">At least </span>
        </>
      )}
      {formatGrams(value)}
      {unit}
      {complete ? null : (
        <span className="sr-only">, not reported for every food</span>
      )}
    </span>
  )
}

export default ReportedGrams
