import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '#/lib/api'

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

/** The day's log. Shared by the whole dashboard and refreshed in place after changes. */
export function useFoodList() {
  return useQuery({
    queryKey: FOOD_LIST_KEY,
    queryFn: async ({ signal }) => {
      const data = await api.food.list({ signal })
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
