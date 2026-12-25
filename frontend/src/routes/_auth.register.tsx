import { useEffect, useRef, useState } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { ApiError, api } from '#/lib/api'
import { step1Schema, step2Schema } from '#/lib/auth-schemas'
import type { Step1Values, Step2Values } from '#/lib/auth-schemas'
import Navbar from '#/components/Navbar'
import { GoogleButton } from '#/components/GoogleButton'
import { AuthLayout, FieldError, FormAlert } from '#/components/AuthLayout'
import { useAuth } from '#/hooks/useAuth'
import { SlowServerNotice } from '#/components/SlowServerNotice'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/_auth/register')({
  validateSearch: (search: Record<string, unknown>): { onboarding?: true } =>
    search.onboarding === true || search.onboarding === 'true'
      ? { onboarding: true }
      : {},
  head: () => ({ meta: [{ title: 'Create an account · Kalora' }] }),
  component: RouteComponent,
})

type Step = 1 | 2 | 3

const GENDERS = [
  ['male', 'Male'],
  ['female', 'Female'],
  ['other', 'Other'],
] as const

const ACTIVITY_LEVELS = [
  ['sedentary', 'Sedentary', 'little to no exercise'],
  ['light', 'Light', '1–3 days a week'],
  ['moderate', 'Moderate', '3–5 days a week'],
  ['active', 'Active', '6–7 days a week'],
  ['very_active', 'Very active', 'intense daily'],
] as const

const GOALS = [
  ['lose_weight', 'Lose weight'],
  ['maintain', 'Maintain'],
  ['gain_weight', 'Gain weight'],
  ['build_muscle', 'Build muscle'],
] as const

const toOptionalNumber = (value: unknown) =>
  value === '' || value === null || value === undefined
    ? undefined
    : Number(value)

function registerErrorMessage(error: unknown) {
  if (!(error instanceof ApiError))
    return "Couldn't create your account. Try again."
  switch (error.code) {
    case 'EMAIL_EXISTS':
      return 'This email is already registered'
    case 'USERNAME_TAKEN':
      return 'This username is already taken'
    case 'VALIDATION_ERROR':
      return 'Please check your information and try again'
    case 'NETWORK_ERROR':
      return "Couldn't reach Kalora. Check your connection and try again."
    case 'RATE_LIMITED':
      return 'Too many attempts. Wait a few minutes and try again.'
    default:
      return "Couldn't create your account. Try again."
  }
}

function RouteComponent() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { onboarding } = Route.useSearch()
  const auth = useAuth()
  const [step, setStep] = useState<Step>(1)
  const [serverError, setServerError] = useState('')
  const [account, setAccount] = useState<Partial<Step1Values>>({})
  const [isGoogleSignup, setIsGoogleSignup] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const stepChanged = useRef(false)

  const step1Form = useForm<Step1Values>({
    resolver: zodResolver(step1Schema),
    defaultValues: { consent: false },
  })
  const step2Form = useForm<Step2Values>({
    resolver: zodResolver(step2Schema),
    defaultValues: {
      activityLevel: 'moderate',
      goal: 'maintain',
      healthConsent: false,
    },
  })

  useEffect(() => {
    if (onboarding && auth.isSuccess && !isGoogleSignup) {
      setIsGoogleSignup(true)
      setAccount({ email: auth.data.email, userName: auth.data.userName })
      setStep(2)
    }
  }, [onboarding, auth.isSuccess, auth.data, isGoogleSignup])

  useEffect(() => {
    if (stepChanged.current) headingRef.current?.focus()
    stepChanged.current = true
  }, [step])

  const goTo = (next: Step) => {
    setServerError('')
    setStep(next)
  }

  const onStep1Submit = (data: Step1Values) => {
    setAccount(data)
    goTo(2)
  }

  const onStep2Submit = async (data: Step2Values) => {
    setServerError('')
    try {
      if (isGoogleSignup) {
        await api.auth.completeOnboarding(data)
      } else {
        await api.auth.register({
          userName: account.userName,
          email: account.email,
          password: account.password,
          gender: data.gender,
          age: data.age,
          height: data.height,
          weight: data.weight,
          goalWeight: data.goalWeight,
          activityLevel: data.activityLevel,
          goal: data.goal,
          healthConsent: data.healthConsent,
        })
      }
      goTo(3)
    } catch (error) {
      setServerError(registerErrorMessage(error))
    }
  }

  const onGoogleCredential = async (credential: string) => {
    setServerError('')
    try {
      const res = await api.auth.googleLogin({ credential })
      if (res.needsOnboarding) {
        setIsGoogleSignup(true)
        setAccount({ email: res.email, userName: res.userName })
        goTo(2)
      } else {
        enterApp()
      }
    } catch {
      setServerError("Google sign-up didn't work. Try again.")
    }
  }

  const enterApp = () => {
    queryClient.removeQueries()
    void navigate({ to: '/dashboard' })
  }

  const alreadyRegistered =
    serverError === 'This email is already registered' ||
    serverError === 'This username is already taken'

  const alert = (
    <div className="flex flex-col gap-1 empty:hidden">
      <FormAlert message={serverError} />
      {alreadyRegistered ? (
        <p className="pl-4.75 text-base">
          <Link to="/login" className="link-inline">
            Sign in instead
          </Link>
        </p>
      ) : null}
    </div>
  )

  if (step === 3) {
    return (
      <>
        <Navbar hideSessionLinks />
        <AuthLayout key="done" title="You're all set." headingRef={headingRef}>
          <div className="flex flex-col items-start gap-8">
            <p className="type-lead text-ink-soft">Your account is ready.</p>
            <Button onClick={enterApp}>Go to today</Button>
          </div>
        </AuthLayout>
      </>
    )
  }

  if (step === 2) {
    const { errors, isSubmitting } = step2Form.formState
    const numberField = (
      name: 'age' | 'height' | 'weight',
      label: string,
      className?: string,
    ) => (
      <div className={cn('flex flex-col gap-2', className)}>
        <Label htmlFor={name}>{label}</Label>
        <Input
          {...step2Form.register(name, { valueAsNumber: true })}
          id={name}
          type="number"
          inputMode="decimal"
          aria-invalid={errors[name] ? true : undefined}
          aria-describedby={errors[name] ? `${name}-error` : undefined}
        />
        <FieldError id={`${name}-error`} message={errors[name]?.message} />
      </div>
    )

    return (
      <>
        <Navbar hideSessionLinks />
        <AuthLayout
          key="about"
          title="About you."
          intro="Kalora uses these details to calculate your daily calorie target."
          step={<StepLabel current={2} name="About you" />}
          align="start"
          headingRef={headingRef}
        >
          <form
            noValidate
            onSubmit={step2Form.handleSubmit(onStep2Submit)}
            className="flex flex-col gap-8"
          >
            {alert}
            <ChoiceGroup
              legend="Gender"
              name="gender"
              options={GENDERS}
              registration={step2Form.register('gender')}
              error={errors.gender?.message}
              className="grid-cols-3"
            />
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {numberField('age', 'Age', 'col-span-2 sm:col-span-1')}
              {numberField('height', 'Height (cm)')}
              {numberField('weight', 'Weight (kg)')}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="goalWeight">
                Goal weight (kg)
                <span className="font-normal text-ink-muted">optional</span>
              </Label>
              <Input
                {...step2Form.register('goalWeight', {
                  setValueAs: toOptionalNumber,
                })}
                id="goalWeight"
                type="number"
                inputMode="decimal"
                placeholder="Leave empty if you have none"
                aria-invalid={errors.goalWeight ? true : undefined}
                aria-describedby={
                  errors.goalWeight ? 'goalWeight-error' : undefined
                }
              />
              <FieldError
                id="goalWeight-error"
                message={errors.goalWeight?.message}
              />
            </div>
            <fieldset className="flex min-w-0 flex-col gap-2">
              <legend className="mb-2 text-[0.9375rem] font-medium text-ink">
                Activity level
              </legend>
              <div className="border border-ink">
                {ACTIVITY_LEVELS.map(([value, label, detail]) => (
                  <label
                    key={value}
                    className="flex cursor-pointer items-baseline gap-3.5 px-4 py-3 text-base transition-colors duration-150 ease-soft not-first:border-t not-first:border-hairline hover:bg-tint has-checked:bg-wash has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-ring"
                  >
                    <input
                      {...step2Form.register('activityLevel')}
                      type="radio"
                      value={value}
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className="flex size-4 shrink-0 translate-y-0.5 items-center justify-center rounded-full border border-ink after:size-2 after:scale-0 after:rounded-full after:bg-ink after:transition-transform after:duration-150 after:ease-soft peer-checked:after:scale-100"
                    />
                    <span>
                      <span className="font-medium text-ink">{label}</span>
                      <span className="text-ink-soft"> · {detail}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <ChoiceGroup
              legend="Goal"
              name="goal"
              options={GOALS}
              registration={step2Form.register('goal')}
              className="grid-cols-2 sm:grid-cols-4"
            />
            <div className="flex flex-col gap-2">
              <label className="flex cursor-pointer items-start gap-3 text-[0.9375rem] text-ink-soft">
                <input
                  {...step2Form.register('healthConsent')}
                  type="checkbox"
                  className="peer sr-only"
                  aria-invalid={errors.healthConsent ? true : undefined}
                  aria-describedby={
                    errors.healthConsent ? 'health-consent-error' : undefined
                  }
                />
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex size-5 shrink-0 items-center justify-center border border-ink transition-colors duration-150 ease-soft peer-checked:bg-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ring peer-aria-invalid:border-danger after:h-1.5 after:w-2.5 after:-translate-y-px after:-rotate-45 after:border-b-2 after:border-l-2 after:border-paper after:opacity-0 after:transition-opacity after:duration-150 peer-checked:after:opacity-100"
                />
                <span>
                  I explicitly consent to Kalora using these details and the
                  meals I log, which may count as health data, to calculate my
                  calorie target and show my food log. I can withdraw by
                  deleting my account. See the{' '}
                  <Link
                    to="/privacy"
                    hash="health-data"
                    target="_blank"
                    className="link-inline"
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              <FieldError
                id="health-consent-error"
                message={errors.healthConsent?.message}
              />
            </div>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
              {isGoogleSignup ? null : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => goTo(1)}
                  disabled={isSubmitting}
                >
                  Back
                </Button>
              )}
              <Button
                type="submit"
                loading={isSubmitting}
                className={cn(isGoogleSignup && 'col-span-2')}
              >
                Create account
              </Button>
            </div>
            <SlowServerNotice waiting={isSubmitting} />
          </form>
        </AuthLayout>
      </>
    )
  }

  const { errors } = step1Form.formState
  const textField = (
    name: 'userName' | 'email' | 'password' | 'confirmPassword',
    label: string,
    props: React.ComponentProps<'input'>,
    help?: string,
  ) => {
    const describedBy = [
      help ? `${name}-help` : null,
      errors[name] ? `${name}-error` : null,
    ]
      .filter(Boolean)
      .join(' ')
    return (
      <div className="flex flex-col gap-2">
        <Label htmlFor={name}>{label}</Label>
        <Input
          {...step1Form.register(name)}
          {...props}
          id={name}
          aria-invalid={errors[name] ? true : undefined}
          aria-describedby={describedBy || undefined}
        />
        {help && !errors[name] ? (
          <p id={`${name}-help`} className="text-[0.9375rem] text-ink-muted">
            {help}
          </p>
        ) : null}
        <FieldError id={`${name}-error`} message={errors[name]?.message} />
      </div>
    )
  }

  return (
    <>
      <Navbar />
      <AuthLayout
        key="account"
        title="Create your account."
        step={<StepLabel current={1} name="Account" />}
        headingRef={headingRef}
      >
        <form
          noValidate
          onSubmit={step1Form.handleSubmit(onStep1Submit)}
          className="flex flex-col gap-6"
        >
          {alert}
          {textField(
            'userName',
            'Username',
            { type: 'text', autoComplete: 'username', autoFocus: true },
            '3–20 letters, numbers or underscores.',
          )}
          {textField('email', 'Email', {
            type: 'email',
            autoComplete: 'email',
          })}
          <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
            {textField(
              'password',
              'Password',
              { type: 'password', autoComplete: 'new-password' },
              'At least 8 characters.',
            )}
            {textField('confirmPassword', 'Confirm password', {
              type: 'password',
              autoComplete: 'new-password',
            })}
          </div>
          <div className="flex flex-col gap-2">
            <label className="flex cursor-pointer items-start gap-3 text-[0.9375rem] text-ink-soft">
              <input
                {...step1Form.register('consent')}
                type="checkbox"
                className="peer sr-only"
                aria-invalid={errors.consent ? true : undefined}
                aria-describedby={errors.consent ? 'consent-error' : undefined}
              />
              <span
                aria-hidden="true"
                className="mt-0.5 flex size-5 shrink-0 items-center justify-center border border-ink transition-colors duration-150 ease-soft peer-checked:bg-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ring peer-aria-invalid:border-danger after:h-1.5 after:w-2.5 after:-translate-y-px after:-rotate-45 after:border-b-2 after:border-l-2 after:border-paper after:opacity-0 after:transition-opacity after:duration-150 peer-checked:after:opacity-100"
              />
              <span>
                I am at least 16 years old, agree to the{' '}
                <Link to="/terms" target="_blank" className="link-inline">
                  Terms of Service
                </Link>{' '}
                and have read the{' '}
                <Link to="/privacy" target="_blank" className="link-inline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
            <FieldError id="consent-error" message={errors.consent?.message} />
          </div>
          <Button type="submit" className="w-full">
            Continue
          </Button>
        </form>

        <div className="mt-6 flex flex-col gap-6">
          <p className="flex items-center gap-4 text-[0.9375rem] text-ink-muted before:h-px before:flex-1 before:bg-hairline after:h-px after:flex-1 after:bg-hairline">
            or
          </p>
          <GoogleButton
            onCredential={(credential) => void onGoogleCredential(credential)}
            onError={() =>
              setServerError("Google sign-up didn't work. Try again.")
            }
          />
          <p className="text-[0.9375rem] text-ink-soft">
            By continuing with Google, you confirm you are at least 16 and agree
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
            Already have an account?{' '}
            <Link to="/login" className="link-inline">
              Log in
            </Link>
          </p>
        </div>
      </AuthLayout>
    </>
  )
}

function StepLabel({ current, name }: { current: number; name: string }) {
  return (
    <>
      <span className="font-semibold text-ink">Step {current} of 2</span> ·{' '}
      {name}
    </>
  )
}

function ChoiceGroup({
  legend,
  name,
  options,
  registration,
  error,
  className,
}: {
  legend: string
  name: string
  options: ReadonlyArray<readonly [string, string]>
  registration: UseFormRegisterReturn
  error?: string
  className?: string
}) {
  return (
    <fieldset
      className="flex min-w-0 flex-col gap-2"
      aria-describedby={error ? `${name}-error` : undefined}
    >
      <legend className="mb-2 text-[0.9375rem] font-medium text-ink">
        {legend}
      </legend>
      <div
        className={cn(
          'grid gap-px border border-ink bg-ink',
          error && 'border-danger',
          className,
        )}
      >
        {options.map(([value, label]) => (
          <label
            key={value}
            className="relative flex h-12 cursor-pointer items-center justify-center bg-paper px-2 text-center text-[0.9375rem] font-medium text-ink transition-colors duration-150 ease-soft select-none hover:bg-tint has-checked:bg-ink has-checked:text-paper has-focus-visible:z-10 has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ring"
          >
            <input
              {...registration}
              type="radio"
              value={value}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </div>
      <FieldError id={`${name}-error`} message={error} />
    </fieldset>
  )
}
