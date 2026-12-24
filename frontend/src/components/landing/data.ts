import type { UsdaFood } from '#/lib/api'
import { NUTRIENT_IDS, nutrientsFor, sumReported } from '#/lib/nutrients'
import { generateMealVerdict } from '#/lib/verdicts'
import type { Meal } from '#/lib/verdicts'
import type { CutoutName } from './cutouts'

/*
 * The example day on the landing page. Values per 100 g are copied from
 * backend/src/data/usda-foods.json (data.test.ts checks they still match) and
 * every number shown is worked out by the same functions the app uses.
 */
export const DAY_GOAL = 2100

function food(
  fdcId: number,
  description: string,
  per100g: [
    kcal: number,
    protein: number,
    fat: number,
    carbs: number,
    fiber: number,
    sugar: number,
  ],
): UsdaFood {
  const ids = [
    NUTRIENT_IDS.CALORIES,
    NUTRIENT_IDS.PROTEIN,
    NUTRIENT_IDS.FAT,
    NUTRIENT_IDS.CARBS,
    NUTRIENT_IDS.FIBER,
    NUTRIENT_IDS.SUGAR,
  ]
  return {
    fdcId,
    description,
    foodNutrients: ids.map((nutrientId, i) => ({
      nutrientId,
      value: per100g[i],
    })),
  }
}

export const FOODS = {
  croissant: food(
    174987,
    'Croissants, butter',
    [406, 8.2, 21, 45.8, 2.6, 11.26],
  ),
  chicken: food(
    171477,
    'Chicken, broilers or fryers, breast, meat only, cooked, roasted',
    [165, 31.02, 3.57, 0, 0, 0],
  ),
  fries: food(
    2709461,
    'Potato, french fries, fast food',
    [312, 3.43, 14.73, 41.44, 3.8, 0.3],
  ),
  avocado: food(
    171705,
    'Avocados, raw, all commercial varieties',
    [160, 2, 14.66, 8.53, 6.7, 0.66],
  ),
  burger: food(
    2706888,
    'Cheeseburger, NFS',
    [296, 17.87, 16.15, 18.71, 0.6, 2.98],
  ),
} satisfies Record<string, UsdaFood>

type FoodKey = keyof typeof FOODS & CutoutName

const LOG: ReadonlyArray<{
  key: FoodKey
  name: string
  listName: string
  grams: number
  time: string
  hour: number
  meal: Meal['category']
}> = [
  {
    key: 'croissant',
    name: 'Croissant',
    listName: 'Croissants',
    grams: 60,
    time: '8:10 AM',
    hour: 8,
    meal: 'breakfast',
  },
  {
    key: 'chicken',
    name: 'Chicken breast',
    listName: 'Chicken breast',
    grams: 180,
    time: '1:05 PM',
    hour: 13,
    meal: 'lunch',
  },
  {
    key: 'fries',
    name: 'French fries',
    listName: 'French fries',
    grams: 137,
    time: '1:05 PM',
    hour: 13,
    meal: 'lunch',
  },
  {
    key: 'avocado',
    name: 'Avocado',
    listName: 'Avocados',
    grams: 100,
    time: '4:30 PM',
    hour: 16,
    meal: 'snack',
  },
  {
    key: 'burger',
    name: 'Cheeseburger',
    listName: 'Cheeseburger',
    grams: 220,
    time: '7:40 PM',
    hour: 19,
    meal: 'dinner',
  },
]

export const ENTRIES = LOG.map((entry) => ({
  ...entry,
  description: FOODS[entry.key].description,
  nutrients: nutrientsFor(FOODS[entry.key], entry.grams),
}))
export type DayEntry = (typeof ENTRIES)[number]

export function totalsOf(entries: ReadonlyArray<DayEntry>) {
  const sum = (pick: (n: DayEntry['nutrients']) => number) =>
    entries.reduce((total, e) => total + pick(e.nutrients), 0)
  return {
    calories: sum((n) => n.calories),
    protein: sum((n) => n.protein),
    carbs: sum((n) => n.carbs),
    fat: sum((n) => n.fat),
    fiber: sumReported(entries.map((e) => e.nutrients.fiber)),
    sugar: sumReported(entries.map((e) => e.nutrients.sugar)),
  }
}

export const DAY_TOTALS = totalsOf(ENTRIES)
export const DAY_LEFT = DAY_GOAL - DAY_TOTALS.calories

export const MEALS = (['breakfast', 'lunch', 'snack', 'dinner'] as const).map(
  (meal) => {
    const entries = ENTRIES.filter((e) => e.meal === meal)
    const totals = totalsOf(entries)
    return {
      meal,
      entries,
      totals,
      verdict: generateMealVerdict({
        category: meal,
        calories: totals.calories,
        protein: totals.protein,
        carbs: totals.carbs,
        fats: totals.fat,
        fiber: totals.fiber.value,
        sugar: totals.sugar.value,
        hour: entries[0].hour,
        goal: DAY_GOAL,
      }),
    }
  },
)

/** What GET /food/insights answers when this day is the whole log. */
export const DAY_INSIGHTS = [
  {
    name: 'Late-evening calories',
    detail: '0% of your calories come from meals logged after 8 PM',
  },
  {
    name: 'Low-protein breakfasts',
    detail: 'Not enough breakfast logs to detect a pattern',
  },
  {
    name: 'Weekend calories',
    detail: 'Not enough data to compare weekday vs weekend eating',
  },
] as const
