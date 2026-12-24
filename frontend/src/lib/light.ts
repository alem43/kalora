import type { CutoutName } from '#/components/landing/cutouts'

/**
 * The four lights of the landing page's day, used by the app: the ground of
 * the Today page follows the clock, and every meal has the light it is
 * usually eaten in.
 */
export type Light = 'morning' | 'noon' | 'afternoon' | 'evening'

type LightStyle = {
  /** The wall behind the day's words. */
  wall: string
  /** The table the food stands on. */
  table: string
  /** The ground of one meal. */
  panel: string
  /** What stands on the table when nothing logged has a photograph. */
  food: CutoutName
}

export const LIGHTS: Record<Light, LightStyle> = {
  morning: {
    wall: 'bg-noon text-ink',
    table: 'bg-noon-deep',
    panel: 'bg-paper-deep text-ink',
    food: 'croissant',
  },
  noon: {
    wall: 'bg-noon-deep text-ink',
    table: 'bg-leaf',
    panel: 'bg-noon-deep text-ink',
    food: 'chicken',
  },
  afternoon: {
    wall: 'bg-leaf text-ink [--ring:var(--ink)]',
    table: 'bg-leaf-deep',
    panel: 'bg-leaf text-ink [--ring:var(--ink)]',
    food: 'avocado',
  },
  evening: {
    wall: 'bg-evening text-paper [--ring:var(--paper)]',
    table: 'bg-leaf-ink',
    panel: 'bg-evening text-paper [--ring:var(--paper)]',
    food: 'burger',
  },
}

export function lightAt(hour: number): Light {
  if (hour >= 4 && hour < 11) return 'morning'
  if (hour >= 11 && hour < 15) return 'noon'
  if (hour >= 15 && hour < 18) return 'afternoon'
  return 'evening'
}

const MEAL_LIGHT: Record<string, Light> = {
  breakfast: 'morning',
  lunch: 'noon',
  snack: 'afternoon',
  dinner: 'evening',
}

export const mealLight = (meal: string): Light =>
  MEAL_LIGHT[meal.toLowerCase()] ?? 'morning'

/** Buttons on a dark ground: a photograph or the evening wall. */
export const ON_DARK = {
  primary:
    'border-paper bg-paper text-ink before:bg-leaf hover:border-leaf hover:text-ink active:border-leaf focus-visible:outline-leaf',
  secondary:
    'border-paper/60 text-paper before:bg-paper hover:border-paper hover:text-ink active:border-paper active:text-ink focus-visible:outline-leaf',
}

/** The photograph of a food by its short name, for the few foods that have one. */
const PHOTOGRAPHED: ReadonlyArray<[RegExp, CutoutName]> = [
  [/\bcroissants?\b/i, 'croissant'],
  [/\b(cheese|ham)?burger\b/i, 'burger'],
  [/\bfrench fries\b/i, 'fries'],
  [/^avocados?$/i, 'avocado'],
  [/^chicken( breast)?$/i, 'chicken'],
]

export const photographOf = (name: string): CutoutName | undefined =>
  PHOTOGRAPHED.find(([pattern]) => pattern.test(name))?.[1]
