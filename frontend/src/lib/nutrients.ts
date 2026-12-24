import type { UsdaFood } from '#/lib/api'

export const NUTRIENT_IDS = {
  CALORIES: 1008,
  PROTEIN: 1003,
  CARBS: 1005,
  FAT: 1004,
  FIBER: 1079,
  SUGAR: 2000,
} as const

const SOURCES: Record<number, ReadonlyArray<number>> = {
  [NUTRIENT_IDS.CALORIES]: [1008, 2048, 2047],
  [NUTRIENT_IDS.CARBS]: [1005, 1050],
  [NUTRIENT_IDS.SUGAR]: [2000, 1063],
}

function per100g(food: UsdaFood, nutrientId: number): number | null {
  for (const id of SOURCES[nutrientId] ?? [nutrientId]) {
    const value = food.foodNutrients?.find((n) => n.nutrientId === id)?.value
    if (typeof value === 'number' && Number.isFinite(value)) return value
  }
  return null
}

const oneDecimal = (value: number) => Math.round(value * 10) / 10

export function getCalories(food: UsdaFood, qty = 100): number {
  return Math.round(((per100g(food, NUTRIENT_IDS.CALORIES) ?? 0) * qty) / 100)
}

export type NutrientTotals = {
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: number | null
  sugar: number | null
}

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

export function formatNumber(value: number): string {
  return numberFormat.format(Math.round(value))
}

const smallGrams = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 })

export function formatGrams(value: number): string {
  return Math.abs(value) < 10 ? smallGrams.format(value) : formatNumber(value)
}
