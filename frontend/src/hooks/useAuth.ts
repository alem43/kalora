import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { ApiError, api } from '#/lib/api'

const AUTH_QUERY_KEY = ['auth'] as const

/** The signed-in user. One cached request shared by the masthead and every page. */
export function useAuth() {
  return useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: api.auth.me,
    retry: false,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Sends signed-out visitors to the login page. This only shapes navigation;
 * the API still rejects unauthenticated requests.
 */
export function useRequireAuth() {
  const auth = useAuth()
  const navigate = useNavigate()
  const signedOut =
    !auth.isFetching &&
    auth.error instanceof ApiError &&
    auth.error.status === 401

  useEffect(() => {
    if (signedOut) void navigate({ to: '/login', replace: true })
  }, [signedOut, navigate])

  return auth
}

/**
 * Sends visitors who already have a session to their dashboard. `disabled`
 * stops it while the page sends a new Google user to onboarding instead.
 */
export function useRedirectIfSignedIn({ disabled = false } = {}) {
  const auth = useAuth()
  const navigate = useNavigate()
  const signedIn = !disabled && auth.isSuccess && !auth.isFetching

  useEffect(() => {
    if (signedIn) void navigate({ to: '/dashboard', replace: true })
  }, [signedIn, navigate])

  return auth
}
