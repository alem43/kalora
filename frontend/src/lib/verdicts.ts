import { formatGrams, formatNumber } from '#/lib/nutrients'

export type MealCategory = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export type Meal = {
  category: MealCategory
  calories: number
  protein: number
  carbs: number
  fats: number
  /**
   * null when no food in the meal reports it. When only some do, the value is
   * a lower bound and the matching `*Complete` flag is false.
   */
  fiber: number | null
  sugar: number | null
  fiberComplete?: boolean
  sugarComplete?: boolean
  hour: number
  /** The account's daily calorie goal, when it has one. */
  goal?: number | null
  /** "check" words the notes for a food not yet eaten. */
  context?: 'logged' | 'check'
}

export type Insight = {
  text: string
  severity: 1 | 2 | 3
}

export type Verdict = {
  positives: Insight[]
  concerns: Insight[]
  suggestions: Insight[]
  /** Facts shown for reference, without a judgement. */
  info: Insight[]
}

// Each note states the measured amount and, where it makes a claim, the claim
// its source supports. The sources are listed on the How Kalora calculates page.
const PROTEIN_HIGH = 25
const PROTEIN_LOW = 15
const FIBER_LOW = 5
const FIBER_HIGH = 8
const FIBER_DAILY = 25
const SUGAR_REFERENCE = 10
const LATE_HOUR = 22

export function generateMealVerdict(meal: Meal): Verdict {
  const verdict: Verdict = {
    positives: [],
    concerns: [],
    suggestions: [],
    info: [],
  }
  const isSnack = meal.category === 'snack'
  const grams = (value: number, complete = true) =>
    `${complete ? '' : 'At least '}${formatGrams(value)} g`

  if (meal.protein >= PROTEIN_HIGH) {
    verdict.positives.push({
      text: `${grams(meal.protein)} of protein. Studies link meals with about 25–30 g of protein to feeling full for longer.`,
      severity: 2,
    })
  } else if (meal.protein < PROTEIN_LOW && !isSnack) {
    verdict.suggestions.push({
      text: `${grams(meal.protein)} of protein. Adding a protein food, such as eggs, yogurt, fish, chicken, tofu or beans, may help this meal keep you full for longer.`,
      severity: 2,
    })
  }

  // A partial total is a lower bound: it can show that a meal is high in
  // fiber or sugar, never that it is low.
  const fiberComplete = meal.fiberComplete !== false
  if (meal.fiber !== null) {
    if (meal.fiber >= FIBER_HIGH) {
      const share = Math.round((meal.fiber / FIBER_DAILY) * 100)
      verdict.positives.push({
        text: `${grams(meal.fiber, fiberComplete)} of fiber, about ${share}% of the ${FIBER_DAILY} g a day adults are advised to eat.`,
        severity: 1,
      })
    } else if (meal.fiber < FIBER_LOW && fiberComplete && !isSnack) {
      verdict.concerns.push({
        text: `${grams(meal.fiber)} of fiber. Adults are advised to eat about ${FIBER_DAILY} g a day. Vegetables, fruit, beans and whole grains add the most.`,
        severity: 1,
      })
    }
  }

  if (meal.sugar !== null && meal.sugar >= SUGAR_REFERENCE) {
    verdict.info.push({
      text: `${grams(meal.sugar, meal.sugarComplete !== false)} of total sugars. This counts sugar naturally in fruit and milk too, so it isn’t the same as added sugar. Current US dietary guidelines suggest keeping added sugar under 10 g per meal.`,
      severity: 1,
    })
  }

  const goal = meal.goal && meal.goal > 0 ? meal.goal : null
  if (goal) {
    const share = Math.round((meal.calories / goal) * 100)
    verdict.info.push({
      text:
        meal.context === 'check'
          ? `This would be ${share}% of your ${formatNumber(goal)} kcal daily goal.`
          : `This ${isSnack ? 'snack' : 'meal'} is ${share}% of your ${formatNumber(goal)} kcal daily goal.`,
      severity: 1,
    })
  }

  const sizeable = goal ? meal.calories >= goal * 0.25 : meal.calories >= 500
  if (meal.hour >= LATE_HOUR && sizeable) {
    verdict.info.push({
      text: `${meal.context === 'check' ? 'It’s after 10:00 PM.' : 'Eaten after 10:00 PM.'} In a small lab study, eating later in the day made people feel hungrier. Whether this affects weight over time isn’t known.`,
      severity: 1,
    })
  }

  return verdict
}
