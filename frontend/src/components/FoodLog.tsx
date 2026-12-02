import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { api } from '#/lib/api'
import type { UsdaFood } from '#/lib/api'
import { formatTime, toTimeInputValue } from '#/lib/day'
import { mealFromHour, nutrientsFor } from '#/lib/nutrients'
import { FoodSearch } from '#/components/FoodSearch'
import { NutrientTable } from '#/components/NutrientTable'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'

// Generic foods only. Branded results are excluded by FoodSearch.
const LOG_SEARCH_TYPES = 'Foundation,SR Legacy,Survey (FNDDS)'

type FoodLogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Refreshes the day's log after a food is saved. */
  onFoodAdded?: () => unknown
  /** Where focus goes when the drawer closes: the button that opened it. */
  returnFocusRef?: RefObject<HTMLElement | null>
}

type Status = 'editing' | 'saving' | 'saved' | 'error'

function roundedNow() {
  const now = new Date()
  now.setMinutes(Math.floor(now.getMinutes() / 5) * 5, 0, 0)
  return now
}

/** Today at the given "HH:MM", local time. */
function loggedAtFrom(time: string): Date | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time)
  if (!match) return null
  const date = new Date()
  date.setHours(Number(match[1]), Number(match[2]), 0, 0)
  return date
}

const FoodLog = ({
  open,
  onOpenChange,
  onFoodAdded,
  returnFocusRef,
}: FoodLogProps) => {
  const [selected, setSelected] = useState<UsdaFood | null>(null)
  const [quantity, setQuantity] = useState('100')
  const [time, setTime] = useState('')
  const [status, setStatus] = useState<Status>('editing')
  const [attempted, setAttempted] = useState(false)

  const closeTimer = useRef<number | undefined>(undefined)

  // Start fresh each time the drawer opens.
  useEffect(() => {
    if (open) {
      setSelected(null)
      setQuantity('100')
      setTime(toTimeInputValue(roundedNow()))
      setStatus('editing')
      setAttempted(false)
    }
    return () => window.clearTimeout(closeTimer.current)
  }, [open])

  const grams = Number(quantity)
  const quantityError =
    quantity.trim() === '' || !Number.isFinite(grams) || grams <= 0
      ? 'Enter an amount in grams, more than 0.'
      : null
  const loggedAt = loggedAtFrom(time)
  const timeError = !loggedAt
    ? 'Enter the time you ate it.'
    : loggedAt.getTime() > Date.now()
      ? `That time hasn't happened yet. Enter a time up to ${formatTime(new Date())}.`
      : null
  const nutrients =
    selected && !quantityError ? nutrientsFor(selected, grams) : null
  const meal = loggedAt ? mealFromHour(loggedAt.getHours()) : null

  const handleSubmit = async () => {
    setAttempted(true)
    if (
      !selected ||
      quantityError ||
      timeError ||
      !loggedAt ||
      !nutrients ||
      !meal
    )
      return
    if (status === 'saving' || status === 'saved') return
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
        mealType: meal,
        loggedAt,
      })
      setStatus('saved')
      void onFoodAdded?.()
      closeTimer.current = window.setTimeout(() => onOpenChange(false), 1200)
    } catch {
      setStatus('error')
    }
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        className="max-h-[92dvh]"
        onCloseAutoFocus={(event) => {
          if (returnFocusRef?.current) {
            event.preventDefault()
            returnFocusRef.current.focus()
          }
        }}
      >
        <div className="mx-auto w-full max-w-2xl overflow-y-auto px-5 pb-2 sm:px-8">
          <DrawerHeader className="gap-2 px-0 pt-6 text-left!">
            <DrawerTitle>Log food</DrawerTitle>
            <DrawerDescription>
              Find a food, set the amount and time, and add it to today's log.
            </DrawerDescription>
          </DrawerHeader>

          {!selected ? (
            <div className="animate-page-in pt-2 pb-4">
              <FoodSearch
                types={LOG_SEARCH_TYPES}
                excludeBranded
                onSelect={setSelected}
                placeholder="Banana, oats, chicken breast"
                autoFocus
              />
            </div>
          ) : (
            <form
              id="food-log-form"
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                void handleSubmit()
              }}
              className="animate-page-in space-y-7 pt-2 pb-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
                <p className="type-subheading min-w-0 break-words text-ink">
                  {selected.description}
                </p>
                <Button
                  type="button"
                  variant="link"
                  size="xs"
                  onClick={() => setSelected(null)}
                  disabled={status === 'saving' || status === 'saved'}
                >
                  Change food
                </Button>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="food-log-quantity">Amount (grams)</Label>
                  <Input
                    id="food-log-quantity"
                    type="number"
                    inputMode="decimal"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    aria-invalid={attempted && quantityError ? true : undefined}
                    aria-describedby={
                      attempted && quantityError
                        ? 'food-log-quantity-error'
                        : undefined
                    }
                  />
                  {attempted && quantityError ? (
                    <p
                      id="food-log-quantity-error"
                      className="type-caption font-semibold text-danger"
                    >
                      {quantityError}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="food-log-time">Time</Label>
                  <Input
                    id="food-log-time"
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    aria-invalid={
                      timeError && (attempted || time) ? true : undefined
                    }
                    aria-describedby={
                      timeError && (attempted || time)
                        ? 'food-log-time-error'
                        : 'food-log-meal'
                    }
                  />
                  {timeError && (attempted || time) ? (
                    <p
                      id="food-log-time-error"
                      className="type-caption font-semibold text-danger"
                    >
                      {timeError}
                    </p>
                  ) : (
                    <p
                      id="food-log-meal"
                      className="type-caption text-ink-soft"
                    >
                      {meal ? `Saved as ${meal}, from the time.` : ''}
                    </p>
                  )}
                </div>
              </div>

              {nutrients ? (
                <NutrientTable
                  values={nutrients}
                  caption={`In ${quantity} g`}
                />
              ) : null}
            </form>
          )}

          <p role="status" className="type-body text-ink empty:hidden">
            {status === 'saved'
              ? `${selected?.description ?? 'Food'} logged.`
              : ''}
          </p>
          {status === 'error' ? (
            <p
              role="alert"
              className="type-body mt-2 font-semibold text-danger"
            >
              Couldn't save this entry. Check your connection and try again.
            </p>
          ) : null}

          <DrawerFooter className="flex-row gap-3 border-t border-hairline px-0 pt-5 pb-6">
            <Button
              type="submit"
              form="food-log-form"
              className="flex-1"
              disabled={!selected}
              loading={status === 'saving'}
            >
              {status === 'saved'
                ? 'Logged'
                : status === 'error'
                  ? 'Try again'
                  : 'Log it'}
            </Button>
            <DrawerClose asChild>
              <Button variant="outline" disabled={status === 'saving'}>
                Cancel
              </Button>
            </DrawerClose>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

export default FoodLog
