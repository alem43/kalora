import {
  createFileRoute,
  redirect,
  useNavigate,
  Link,
} from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useState } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import { api, ApiError } from '#/lib/api'
import { AuthShell } from '#/components/AuthShell'
import { Field, FormError, primaryButton } from '#/components/ui'

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
})

type LoginValues = z.infer<typeof loginSchema>

export const Route = createFileRoute('/login')({
  beforeLoad: async () => {
    const user = await api.auth.me().catch(() => null)
    if (user) throw redirect({ to: '/dashboard' })
  },
  component: RouteComponent,
})

function RouteComponent() {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (data: LoginValues) => {
    try {
      setServerError('')
      await api.auth.login(data)
      navigate({ to: '/dashboard' })
    } catch (error) {
      if (error instanceof ApiError) {
        setServerError(
          error.status === 401
            ? 'Wrong email or password.'
            : `Something went wrong (${error.code}). Try again.`,
        )
      } else {
        setServerError(
          "Can't reach the server. Check your connection and try again.",
        )
      }
    }
  }

  return (
    <AuthShell
      title="Log in"
      footer={
        <>
          New to Kalora?{' '}
          <Link
            to="/register"
            className="font-medium text-pine underline underline-offset-4"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && <FormError>{serverError}</FormError>}
        <Field
          {...register('email')}
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
          placeholder="you@example.com"
          error={errors.email?.message}
        />
        <Field
          {...register('password')}
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className={`${primaryButton} mt-2`}
        >
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3 text-sm text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>

      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={async (credentialResponse) => {
            try {
              setServerError('')
              await api.auth.googleLogin({
                credential: credentialResponse.credential,
              })
              navigate({ to: '/dashboard' })
            } catch {
              setServerError('Google sign-in failed. Try again.')
            }
          }}
          onError={() => setServerError('Google sign-in failed. Try again.')}
          theme="outline"
          size="large"
          text="continue_with"
          shape="rectangular"
          width="100%"
        />
      </div>
      <p className="mt-4 text-xs text-muted">
        By continuing with Google, you confirm you are at least 13 and agree to
        the{' '}
        <Link to="/terms" className="underline">
          Terms
        </Link>{' '}
        and{' '}
        <Link to="/privacy" className="underline">
          Privacy Policy
        </Link>
        .
      </p>
    </AuthShell>
  )
}
