import { useEffect, useMemo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { generateMealVerdict } from '../lib/verdicts'
import type { MealCategory } from '../lib/verdicts'
import { api } from '#/lib/api'
import type { UsdaFood } from '#/lib/api'
import { mealFromHour, nutrientsFor } from '#/lib/nutrients'
import { FoodSearch } from '#/components/FoodSearch'
import { NutrientTable } from '#/components/NutrientTable'
import { MealNotes } from '#/components/MealNotes'
import { useAuth } from '#/hooks/useAuth'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

const MEAL_CATEGORIES: Array<MealCategory> = [
  'breakfast',
  'lunch',
  'dinner',
  'snack',
]

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onFoodLogged?: () => unknown
  /** Where focus goes when the dialog closes: the button that opened it. */
  returnFocusRef?: RefObject<HTMLElement | null>
}

type Status = 'editing' | 'saving' | 'saved' | 'error'

/**
 * Shows a food's nutrients and notes before eating. Nothing is saved unless the
 * user logs it. Uses the API's default search scope, unlike FoodLog.
 */
export function ShouldIEatThis({
  open,
  onOpenChange,
  onFoodLogged,
  returnFocusRef,
}: Props) {
  const auth = useAuth()
  const [selected, setSelected] = useState<UsdaFood | null>(null)
  const [quantity, setQuantity] = useState('100')
  const [mealCategory, setMealCategory] = useState<MealCategory>(
    mealFromHour(new Date().getHours()),
  )
  const [status, setStatus] = useState<Status>('editing')

  const closeTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (open) {
      setSelected(null)
      setQuantity('100')
      setMealCategory(mealFromHour(new Date().getHours()))
      setStatus('editing')
    }
    return () => window.clearTimeout(closeTimer.current)
  }, [open])

  const grams = Number(quantity)
  const quantityError =
    quantity.trim() === '' || !Number.isFinite(grams) || grams <= 0
      ? 'Enter an amount in grams, more than 0.'
      : null

  const nutrients = useMemo(
    () => (selected && !quantityError ? nutrientsFor(selected, grams) : null),
    [selected, grams, quantityError],
  )

  const verdict = useMemo(() => {
    if (!nutrients) return null
    return generateMealVerdict({
      category: mealCategory,
      calories: nutrients.calories,
      protein: nutrients.protein,
      carbs: nutrients.carbs,
      fats: nutrients.fat,
      fiber: nutrients.fiber,
      sugar: nutrients.sugar,
      hour: new Date().getHours(),
      goal: auth.data?.calorieGoal,
      context: 'check',
    })
  }, [nutrients, mealCategory, auth.data?.calorieGoal])

  const hasNotes =
    !!verdict &&
    verdict.positives.length +
      verdict.concerns.length +
      verdict.suggestions.length +
      verdict.info.length >
      0

  const handleLog = async () => {
    if (!selected || !nutrients || status === 'saving' || status === 'saved')
      return
    setStatus('saving')
    try {
      await api.food.create({
        foodName: selected.description,
        quantity: grams,
        calories: nutrients.calories,
        protein: nutrients.protein,
        carbs: nutrients.carbs,
        fat: nutrients.fat,
        fiber: nutrients.fiber ?? undefined,
        sugar: nutrients.sugar ?? undefined,
        mealType: mealCategory,
        loggedAt: new Date(),
      })
      setStatus('saved')
      void onFoodLogged?.()
      closeTimer.current = window.setTimeout(() => onOpenChange(false), 1200)
    } catch {
      setStatus('error')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-2xl"
        finalFocus={returnFocusRef ?? true}
      >
        <DialogHeader>
          <DialogTitle>Should I eat this?</DialogTitle>
          <DialogDescription>
            See a food's numbers and Kalora's notes before you eat it. Nothing
            is saved unless you log it.
          </DialogDescription>
        </DialogHeader>

        {!selected ? (
          <FoodSearch
            onSelect={setSelected}
            placeholder="Croissant, apple, pasta"
            autoFocus
          />
        ) : (
          <div className="animate-page-in space-y-7">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
              <p className="type-subheading min-w-0 break-words text-ink">
                {selected.description}
              </p>
              <Button
                variant="link"
                size="xs"
                onClick={() => setSelected(null)}
                disabled={status === 'saving' || status === 'saved'}
              >
                Change food
              </Button>
            </div>

            <div className="grid gap-5 sm:grid-cols-[12rem_minmax(0,1fr)]">
              <div className="space-y-2">
                <Label htmlFor="check-quantity">Amount (grams)</Label>
                <Input
                  id="check-quantity"
                  type="number"
                  inputMode="decimal"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  aria-invalid={quantityError ? true : undefined}
                  aria-describedby={
                    quantityError ? 'check-quantity-error' : undefined
                  }
                />
                {quantityError ? (
                  <p
                    id="check-quantity-error"
                    className="type-caption font-semibold text-danger"
                  >
                    {quantityError}
                  </p>
                ) : null}
              </div>
              <fieldset className="min-w-0 space-y-2">
                <legend className="mb-2 text-[0.9375rem] leading-snug font-medium text-ink">
                  Meal
                </legend>
                <div className="grid grid-cols-2 border border-ink sm:grid-cols-4">
                  {MEAL_CATEGORIES.map((cat, index) => (
                    <label
                      key={cat}
                      className={cn(
                        'relative flex h-12 cursor-pointer items-center justify-center text-[0.9375rem] font-medium capitalize text-ink transition-colors duration-150 ease-soft select-none hover:bg-tint has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ring',
                        index % 2 === 1 && 'border-l border-ink',
                        index >= 2 && 'border-t border-ink sm:border-t-0',
                        index === 2 && 'sm:border-l',
                      )}
                    >
                      <input
                        type="radio"
                        name="check-meal"
                        value={cat}
                        checked={mealCategory === cat}
                        onChange={() => setMealCategory(cat)}
                        className="sr-only"
                      />
                      {cat}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>

            {nutrients ? (
              <NutrientTable values={nutrients} caption={`In ${quantity} g`} />
            ) : null}

            {nutrients ? (
              <section
                aria-labelledby="check-notes-heading"
                className="space-y-4"
              >
                <h3
                  id="check-notes-heading"
                  className="type-subheading text-ink"
                >
                  Kalora's notes
                </h3>
                {hasNotes ? (
                  <MealNotes verdict={verdict} mode="full" />
                ) : (
                  <p className="type-body text-ink-soft">
                    No notes for this amount.
                  </p>
                )}
              </section>
            ) : null}

            <p role="status" className="type-body text-ink empty:hidden">
              {status === 'saved' ? `${selected.description} logged.` : ''}
            </p>
            {status === 'error' ? (
              <p role="alert" className="type-body font-semibold text-danger">
                Couldn't save this entry. Check your connection and try again.
              </p>
            ) : null}

            <div className="flex gap-3 border-t border-hairline pt-5">
              <Button
                className="flex-1"
                onClick={handleLog}
                disabled={!nutrients}
                loading={status === 'saving'}
              >
                {status === 'saved'
                  ? 'Logged'
                  : status === 'error'
                    ? 'Try again'
                    : 'Log it'}
              </Button>
              <DialogClose
                render={
                  <Button variant="outline" disabled={status === 'saving'} />
                }
              >
                Close
              </DialogClose>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default ShouldIEatThis
