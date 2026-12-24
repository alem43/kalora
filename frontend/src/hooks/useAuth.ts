import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { ApiError, api } from '#/lib/api'

const AUTH_QUERY_KEY = ['auth'] as const

export function useAuth() {
  return useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: api.auth.me,
    retry: false,
    staleTime: 5 * 60 * 1000,
  })
}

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

export function useRedirectIfSignedIn({ disabled = false } = {}) {
  const auth = useAuth()
  const navigate = useNavigate()
  const signedIn = !disabled && auth.isSuccess && !auth.isFetching

  useEffect(() => {
    if (signedIn) void navigate({ to: '/dashboard', replace: true })
  }, [signedIn, navigate])

  return auth
}
