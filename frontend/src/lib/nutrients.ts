import type { UsdaFood } from '#/lib/api'

/** USDA FoodData Central nutrient ids. Values are per 100 g. */
export const NUTRIENT_IDS = {
  CALORIES: 1008,
  PROTEIN: 1003,
  CARBS: 1005,
  FAT: 1004,
  FIBER: 1079,
  SUGAR: 2000,
} as const

// Where USDA reports the same quantity under another nutrient, in order of
// preference. Foundation foods report energy from Atwater specific (2048) or
// general (2047) factors instead of 1008, sugars as 1063 and sometimes
// carbohydrate only by summation (1050). The API normalises these too; this
// keeps the client correct for any response that is not normalised.
const SOURCES: Record<number, ReadonlyArray<number>> = {
  [NUTRIENT_IDS.CALORIES]: [1008, 2048, 2047],
  [NUTRIENT_IDS.CARBS]: [1005, 1050],
  [NUTRIENT_IDS.SUGAR]: [2000, 1063],
}

/** Per-100 g value, or null when USDA does not report it for this food. */
function per100g(food: UsdaFood, nutrientId: number): number | null {
  for (const id of SOURCES[nutrientId] ?? [nutrientId]) {
    const value = food.foodNutrients?.find((n) => n.nutrientId === id)?.value
    if (typeof value === 'number' && Number.isFinite(value)) return value
  }
  return null
}

const oneDecimal = (value: number) => Math.round(value * 10) / 10

/** Kilocalories in `qty` grams, rounded to a whole number. */
export function getCalories(food: UsdaFood, qty = 100): number {
  return Math.round(((per100g(food, NUTRIENT_IDS.CALORIES) ?? 0) * qty) / 100)
}

export type NutrientTotals = {
  calories: number
  protein: number
  carbs: number
  fat: number
  /** null when USDA does not report it for this food. */
  fiber: number | null
  sugar: number | null
}

/**
 * Nutrients in `qty` grams. Grams keep one decimal so that small portions do
 * not round to 0 and daily totals do not drift; display rounds them.
 */
export function nutrientsFor(food: UsdaFood, qty: number): NutrientTotals {
  const grams = (id: number) => {
    const value = per100g(food, id)
    return value === null ? null : oneDecimal((value * qty) / 100)
  }
  return {
    calories: getCalories(food, qty),
    protein: grams(NUTRIENT_IDS.PROTEIN) ?? 0,
    carbs: grams(NUTRIENT_IDS.CARBS) ?? 0,
    fat: grams(NUTRIENT_IDS.FAT) ?? 0,
    fiber: grams(NUTRIENT_IDS.FIBER),
    sugar: grams(NUTRIENT_IDS.SUGAR),
  }
}

/**
 * A total over foods that may not all report a nutrient. `value` is null when
 * none of them report it; when only some do, `complete` is false and `value`
 * is a lower bound.
 */
export type ReportedSum = { value: number | null; complete: boolean }

export function sumReported(
  values: ReadonlyArray<number | null | undefined>,
): ReportedSum {
  if (values.length === 0) return { value: 0, complete: true }
  let value: number | null = null
  let complete = true
  for (const v of values) {
    const n = v === null || v === undefined ? Number.NaN : Number(v)
    if (Number.isFinite(n)) value = (value ?? 0) + n
    else complete = false
  }
  return { value, complete }
}

/** Meal type from the hour of day. */
export function mealFromHour(
  hour: number,
): 'breakfast' | 'lunch' | 'dinner' | 'snack' {
  if (hour >= 5 && hour < 11) return 'breakfast'
  if (hour >= 11 && hour < 16) return 'lunch'
  if (hour >= 16 && hour < 22) return 'dinner'
  return 'snack'
}

const numberFormat = new Intl.NumberFormat('en-GB', {
  maximumFractionDigits: 0,
})

/** "1,573" */
export function formatNumber(value: number): string {
  return numberFormat.format(Math.round(value))
}

const smallGrams = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 })

/** Grams: "0.6" below 10 g, where a decimal matters, whole numbers above. */
export function formatGrams(value: number): string {
  return Math.abs(value) < 10 ? smallGrams.format(value) : formatNumber(value)
}
