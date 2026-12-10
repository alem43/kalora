import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '#/lib/api'
import { localDayKey } from '#/lib/day'

/** One logged food, as GET /food returns it. Numbers are coerced on read. */
export type FoodEntry = {
  id: number
  foodName: string
  quantity: number
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber?: number | null
  sugar?: number | null
  mealType?: string | null
  loggedAt: string
}

export const FOOD_LIST_KEY = ['food', 'list'] as const

/** Start of the local day containing `date`, and of the next one. */
function localDayBounds(date: Date) {
  const from = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const to = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)
  return { from, to }
}

/**
 * Today's log (local time). Shared by the whole dashboard and refreshed in place
 * after changes. The day is part of the key, so a re-render after midnight
 * fetches the new day.
 */
export function useFoodList() {
  const now = new Date()
  return useQuery({
    queryKey: [...FOOD_LIST_KEY, localDayKey(now)],
    queryFn: async ({ signal }) => {
      const data = await api.food.list({ signal, ...localDayBounds(now) })
      return (Array.isArray(data) ? data : []) as Array<FoodEntry>
    },
    staleTime: 30 * 1000,
    retry: 1,
  })
}

/** Refetches the day's log and resolves once the new data is in. */
export function useRefreshFoods() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: FOOD_LIST_KEY })
}
