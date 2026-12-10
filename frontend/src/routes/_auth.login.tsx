import { useState } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { ApiError, api } from '#/lib/api'
import { loginSchema } from '#/lib/auth-schemas'
import type { LoginValues } from '#/lib/auth-schemas'
import Navbar from '#/components/Navbar'
import { GoogleButton } from '#/components/GoogleButton'
import { AuthLayout, FieldError, FormAlert } from '#/components/AuthLayout'
import { useRedirectIfSignedIn } from '#/hooks/useAuth'
import { SlowServerNotice } from '#/components/SlowServerNotice'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export const Route = createFileRoute('/_auth/login')({
  head: () => ({ meta: [{ title: 'Log in · Kalora' }] }),
  component: RouteComponent,
})

function loginErrorMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 401)
    return "That email and password don't match an account."
  if (error instanceof ApiError && error.status === 429)
    return 'Too many attempts. Wait a few minutes and try again.'
  if (error instanceof ApiError && error.code === 'NETWORK_ERROR')
    return "Couldn't reach Kalora. Check your connection and try again."
  return "Couldn't log you in. Try again."
}

function RouteComponent() {
  const [onboarding, setOnboarding] = useState(false)
  useRedirectIfSignedIn({ disabled: onboarding })
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')
  const [googlePending, setGooglePending] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })

  const enterApp = () => {
    queryClient.removeQueries()
    void navigate({ to: '/dashboard' })
  }

  const onSubmit = async (data: LoginValues) => {
    setServerError('')
    try {
      await api.auth.login({ email: data.email, password: data.password })
      enterApp()
    } catch (error) {
      setServerError(loginErrorMessage(error))
    }
  }

  const onGoogleCredential = async (credential: string) => {
    setServerError('')
    setGooglePending(true)
    try {
      const res = await api.auth.googleLogin({ credential })
      if (res.needsOnboarding) {
        // Clearing the cache refetches the session while this page is still
        // mounted; without this the dashboard redirect could win the race.
        setOnboarding(true)
        queryClient.removeQueries()
        void navigate({ to: '/register', search: { onboarding: true } })
      } else {
        enterApp()
      }
    } catch {
      setServerError("Google sign-in didn't work. Try again.")
    } finally {
      setGooglePending(false)
    }
  }

  return (
    <>
      <Navbar />
      <AuthLayout title="Welcome back.">
        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-6"
        >
          <FormAlert message={serverError} />
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              {...register('email')}
              id="email"
              type="email"
              autoComplete="email"
              autoFocus
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? 'email-error' : undefined}
            />
            <FieldError id="email-error" message={errors.email?.message} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Password</Label>
            <Input
              {...register('password')}
              id="password"
              type="password"
              autoComplete="current-password"
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? 'password-error' : undefined}
            />
            <FieldError
              id="password-error"
              message={errors.password?.message}
            />
            <Link
              to="/forgot-password"
              className="link-inline self-start text-[0.9375rem]"
            >
              Forgot your password?
            </Link>
          </div>
          <Button type="submit" loading={isSubmitting} className="w-full">
            Log in
          </Button>
          <SlowServerNotice waiting={isSubmitting || googlePending} />
        </form>

        <div className="mt-6 flex flex-col gap-6">
          <p className="flex items-center gap-4 text-[0.9375rem] text-ink-muted before:h-px before:flex-1 before:bg-hairline after:h-px after:flex-1 after:bg-hairline">
            or
          </p>
          <GoogleButton
            onCredential={(credential) => void onGoogleCredential(credential)}
            onError={() =>
              setServerError("Google sign-in didn't work. Try again.")
            }
          />
          <p className="text-[0.9375rem] text-ink-soft">
            By continuing with Google, you confirm you are at least 13 and agree
            to our{' '}
            <Link to="/terms" className="link-inline">
              Terms
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="link-inline">
              Privacy Policy
            </Link>
            .
          </p>
          <p className="pt-2 text-base text-ink-soft">
            New to Kalora?{' '}
            <Link to="/register" className="link-inline">
              Create an account
            </Link>
          </p>
        </div>
      </AuthLayout>
    </>
  )
}
