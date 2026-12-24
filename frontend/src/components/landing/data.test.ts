import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DAY_GOAL, DAY_LEFT, DAY_TOTALS, ENTRIES, FOODS, MEALS } from './data'

type Row = [number, number, string, string, ...Array<number | null>]

describe('landing example day', () => {
  it('uses the values in the food index', () => {
    const file = resolve(process.cwd(), '../backend/src/data/usda-foods.json')
    const rows = (JSON.parse(readFileSync(file, 'utf8')) as { foods: Row[] })
      .foods
    for (const food of Object.values(FOODS)) {
      const row = rows.find(([id]) => id === food.fdcId)
      expect(row?.[2]).toBe(food.description)
      expect(food.foodNutrients?.map((n) => n.value)).toEqual(row?.slice(4))
    }
  })

  it('adds up to 1,779 of 2,100 kcal', () => {
    expect(ENTRIES.map((e) => e.nutrients.calories)).toEqual([
      244, 297, 427, 160, 651,
    ])
    expect(DAY_TOTALS.calories).toBe(1779)
    expect(DAY_GOAL).toBe(2100)
    expect(DAY_LEFT).toBe(321)
  })

  it('takes the meal notes from the same day', () => {
    const lunch = MEALS.find((m) => m.meal === 'lunch')
    expect(lunch?.verdict.positives[0].text).toMatch(/^61 g of protein\./)
  })
})
