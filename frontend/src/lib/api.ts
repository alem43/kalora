import type { MealCategory } from '#/lib/verdicts'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8787'

export interface ApiErrorResponse {
  error: string
  code?: string
  details?: Array<{ path: string; message: string }>
}

export type InsightsResponse = {
  patterns: Array<{
    id: string
    detected: boolean
    message: string
    detail: string
  }>
  dataRange: {
    days: number
    totalLogs: number
  }
}

/** A food from USDA FoodData Central search. Nutrient values are per 100 g. */
export type UsdaFood = {
  fdcId: number
  description: string
  dataType?: string
  foodNutrients?: Array<{ nutrientId: number; value?: number | null }>
}

export type FoodSearchResponse = { foods?: Array<UsdaFood> }

export type NewFoodEntry = {
  foodName: string
  quantity: number
  calories: number
  protein: number
  carbs: number
  fat: number
  /** Omitted when USDA does not report it for the food. */
  fiber?: number
  sugar?: number
  mealType: MealCategory
  loggedAt: Date
}

export class ApiError extends Error {
  constructor(
    /** HTTP status, or 0 when the request never got a response. */
    public status: number,
    public code: string,
    public details?: Array<{ path: string; message: string }>,
  ) {
    super(code)
    this.name = 'ApiError'
  }
}

function parseJson(text: string): unknown {
  if (!text) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

async function request<T>(
  endpoint: string,
  { headers, ...options }: RequestInit = {},
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase()
  // A Content-Type of application/json makes a cross-origin GET "non-simple",
  // which costs a CORS preflight round trip on every read. Mutating requests
  // keep it, bodiless or not, so the API sees exactly what it saw before.
  const jsonHeader: HeadersInit =
    method === 'GET' || method === 'HEAD'
      ? {}
      : { 'Content-Type': 'application/json' }

  let response: Response
  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      credentials: 'include',
      headers: { ...jsonHeader, ...headers },
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError')
      throw error
    throw new ApiError(0, 'NETWORK_ERROR')
  }

  let text: string
  try {
    text = await response.text()
  } catch {
    throw new ApiError(response.status, 'NETWORK_ERROR')
  }
  const data = parseJson(text)

  if (!response.ok) {
    const body = data as Partial<ApiErrorResponse> | undefined
    throw new ApiError(
      response.status,
      body?.code || 'HTTP_ERROR',
      body?.details,
    )
  }

  if (data === undefined && text) {
    throw new ApiError(response.status, 'PARSE_ERROR')
  }

  return data as T
}

export type GoogleLoginResponse = {
  needsOnboarding?: boolean
  email?: string
  userName?: string
}

export type MeResponse = {
  id: string
  email: string
  userName: string
  calorieGoal: number
  createdAt: number
}

export const api = {
  auth: {
    register: (data: unknown) =>
      request<unknown>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    login: (data: { email: string; password: string }) =>
      request<unknown>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    logout: () =>
      request<unknown>('/auth/logout', {
        method: 'POST',
      }),
    me: ({ signal }: { signal?: AbortSignal } = {}) =>
      request<MeResponse>('/auth/me', { signal }),
    googleLogin: (data: { credential: string }) =>
      request<GoogleLoginResponse>('/auth/google', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    forgotPassword: (data: { email: string }) =>
      request<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    resetPassword: (data: { token: string; password: string }) =>
      request<unknown>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    exportData: () => request<unknown>('/auth/export'),
    deleteAccount: () => request<unknown>('/auth/me', { method: 'DELETE' }),
    completeOnboarding: (data: unknown) =>
      request<unknown>('/auth/onboarding', {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
  },
  food: {
    /** Entries logged in [from, to). Without bounds, the whole history. */
    list: ({
      signal,
      from,
      to,
    }: { signal?: AbortSignal; from?: Date; to?: Date } = {}) => {
      const params = new URLSearchParams()
      if (from) params.set('from', from.toISOString())
      if (to) params.set('to', to.toISOString())
      const query = params.toString()
      return request<unknown>(query ? `/food?${query}` : '/food', { signal })
    },
    create: (data: NewFoodEntry) =>
      request<unknown>('/food', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    delete: (id: number) =>
      request<unknown>(`/food/${id}`, {
        method: 'DELETE',
      }),
    insights: ({ signal }: { signal?: AbortSignal } = {}) =>
      request<InsightsResponse>(
        `/food/insights?${new URLSearchParams({ tz: Intl.DateTimeFormat().resolvedOptions().timeZone }).toString()}`,
        { signal },
      ),
    search: (
      q: string,
      types = 'Foundation,SR Legacy',
      { signal }: { signal?: AbortSignal } = {},
    ) =>
      request<FoodSearchResponse>(
        `/food/search?${new URLSearchParams({ q, types }).toString()}`,
        { signal },
      ),
  },
}
