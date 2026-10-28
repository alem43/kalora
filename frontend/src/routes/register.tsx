import { createFileRoute, useNavigate, Link } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useState } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import { api, ApiError } from '#/lib/api'
import { AuthShell } from '#/components/AuthShell'
import {
  Field,
  FormError,
  SelectField,
  primaryButton,
  secondaryButton,
} from '#/components/ui'

export const Route = createFileRoute('/register')({
  component: RouteComponent,
})

const step1Schema = z
  .object({
    userName: z
      .string()
      .min(3, 'Username must be at least 3 characters')
      .max(20, 'Username must be at most 20 characters')
      .regex(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers, and underscores'),
    email: z.string().email('Enter a valid email'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(50),
    confirmPassword: z.string(),
    consent: z.boolean().refine((v) => v === true, {
      message: 'Accept the Terms and Privacy Policy to continue',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

const step2Schema = z.object({
  gender: z.enum(['male', 'female', 'other'], {
    required_error: 'Select your gender',
  }),
  age: z.number().min(13, 'Must be at least 13').max(120),
  height: z.number().min(100, 'Height must be at least 100 cm').max(250),
  weight: z.number().min(30, 'Weight must be at least 30 kg').max(300),
  goalWeight: z.number().min(30).max(300).optional(),
  activityLevel: z.enum([
    'sedentary',
    'light',
    'moderate',
    'active',
    'very_active',
  ]),
  goal: z.enum(['lose_weight', 'maintain', 'gain_weight', 'build_muscle']),
})

type Step1Values = z.infer<typeof step1Schema>
type Step2Values = z.infer<typeof step2Schema>
type CombinedFormData = Partial<Step1Values> & Partial<Step2Values>

const toNumber = (v: unknown) => (v === '' || v == null ? undefined : Number(v))

function RouteComponent() {
  const navigate = useNavigate()
  const [currentStep, setCurrentStep] = useState(1)
  const [serverError, setServerError] = useState('')
  const [showLoginLink, setShowLoginLink] = useState(false)
  const [formData, setFormData] = useState<CombinedFormData>({})
  const [isGoogleSignup, setIsGoogleSignup] = useState(false)

  const step1Form = useForm<Step1Values>({ resolver: zodResolver(step1Schema) })
  const step2Form = useForm<Step2Values>({
    resolver: zodResolver(step2Schema),
    defaultValues: { activityLevel: 'moderate', goal: 'maintain' },
  })
  const e1 = step1Form.formState.errors
  const e2 = step2Form.formState.errors

  const onStep1Submit = (data: Step1Values) => {
    setFormData((prev) => ({ ...prev, ...data }))
    setCurrentStep(2)
  }

  const onStep2Submit = async (data: Step2Values) => {
    try {
      setServerError('')
      setShowLoginLink(false)

      if (isGoogleSignup) {
        await api.auth.completeOnboarding(data)
      } else {
        const completeData = { ...formData, ...data }
        await api.auth.register({
          userName: completeData.userName!,
          email: completeData.email!,
          password: completeData.password,
          gender: completeData.gender!,
          age: completeData.age!,
          height: completeData.height!,
          weight: completeData.weight!,
          goalWeight: completeData.goalWeight,
          activityLevel: completeData.activityLevel!,
          goal: completeData.goal!,
        })
      }
      setCurrentStep(3)
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === 'EMAIL_EXISTS') {
          setServerError('This email is already registered.')
          setShowLoginLink(true)
        } else if (error.code === 'USERNAME_TAKEN') {
          setServerError('This username is already taken.')
          setShowLoginLink(true)
        } else if (error.code === 'VALIDATION_ERROR') {
          setServerError('Check your details and try again.')
        } else {
          setServerError(`Something went wrong (${error.code}). Try again.`)
        }
      } else {
        setServerError(
          "Can't reach the server. Check your connection and try again.",
        )
      }
      console.error('Registration error:', error)
    }
  }

  const errorNotice = serverError && (
    <FormError>
      {serverError}
      {showLoginLink && (
        <>
          {' '}
          <Link to="/login" className="font-medium underline">
            Log in instead
          </Link>
        </>
      )}
    </FormError>
  )

  if (currentStep === 3) {
    return (
      <AuthShell
        title="Account created"
        subtitle="Your daily calorie target is set."
      >
        <button
          onClick={() => navigate({ to: '/dashboard' })}
          className={primaryButton}
        >
          Open dashboard
        </button>
      </AuthShell>
    )
  }

  if (currentStep === 2) {
    return (
      <AuthShell
        title="About you"
        subtitle="Step 2 of 2. Used to set your daily calorie target."
        width="max-w-md"
      >
        <form
          onSubmit={step2Form.handleSubmit(onStep2Submit)}
          className="space-y-4"
          noValidate
        >
          {errorNotice}
          <div className="grid grid-cols-2 gap-4">
            <SelectField
              {...step2Form.register('gender')}
              label="Gender"
              error={e2.gender?.message}
            >
              <option value="">Select</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </SelectField>
            <Field
              {...step2Form.register('age', { valueAsNumber: true })}
              label="Age"
              type="number"
              inputMode="numeric"
              placeholder="25"
              error={e2.age?.message}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field
              {...step2Form.register('height', { valueAsNumber: true })}
              label="Height (cm)"
              type="number"
              inputMode="decimal"
              placeholder="170"
              error={e2.height?.message}
            />
            <Field
              {...step2Form.register('weight', { valueAsNumber: true })}
              label="Weight (kg)"
              type="number"
              inputMode="decimal"
              placeholder="70"
              error={e2.weight?.message}
            />
          </div>
          <Field
            {...step2Form.register('goalWeight', { setValueAs: toNumber })}
            label="Goal weight (kg)"
            hint="Optional"
            type="number"
            inputMode="decimal"
            placeholder="65"
            error={e2.goalWeight?.message}
          />
          <SelectField
            {...step2Form.register('activityLevel')}
            label="Activity level"
          >
            <option value="sedentary">Sedentary (little or no exercise)</option>
            <option value="light">Light (1–3 days a week)</option>
            <option value="moderate">Moderate (3–5 days a week)</option>
            <option value="active">Active (6–7 days a week)</option>
            <option value="very_active">
              Very active (intense daily training)
            </option>
          </SelectField>
          <SelectField {...step2Form.register('goal')} label="Goal">
            <option value="lose_weight">Lose weight</option>
            <option value="maintain">Maintain weight</option>
            <option value="gain_weight">Gain weight</option>
            <option value="build_muscle">Build muscle</option>
          </SelectField>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              className={secondaryButton}
            >
              Back
            </button>
            <button
              type="submit"
              disabled={step2Form.formState.isSubmitting}
              className={primaryButton}
            >
              {step2Form.formState.isSubmitting
                ? 'Creating account…'
                : 'Create account'}
            </button>
          </div>
        </form>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Step 1 of 2"
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-pine underline underline-offset-4"
          >
            Log in
          </Link>
        </>
      }
    >
      <form
        onSubmit={step1Form.handleSubmit(onStep1Submit)}
        className="space-y-4"
        noValidate
      >
        {errorNotice}
        <Field
          {...step1Form.register('userName')}
          label="Username"
          autoComplete="username"
          autoFocus
          error={e1.userName?.message}
        />
        <Field
          {...step1Form.register('email')}
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={e1.email?.message}
        />
        <Field
          {...step1Form.register('password')}
          label="Password"
          hint="8+ characters"
          type="password"
          autoComplete="new-password"
          error={e1.password?.message}
        />
        <Field
          {...step1Form.register('confirmPassword')}
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={e1.confirmPassword?.message}
        />
        <div>
          <label className="flex items-start gap-3 text-sm">
            <input
              {...step1Form.register('consent')}
              type="checkbox"
              className="mt-0.5 h-4 w-4 shrink-0 accent-pine"
            />
            <span>
              I am at least 13 and agree to the{' '}
              <Link
                to="/terms"
                target="_blank"
                className="font-medium text-pine underline"
              >
                Terms
              </Link>{' '}
              and{' '}
              <Link
                to="/privacy"
                target="_blank"
                className="font-medium text-pine underline"
              >
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {e1.consent && (
            <p role="alert" className="mt-1.5 text-sm text-error">
              {e1.consent.message}
            </p>
          )}
        </div>
        <button type="submit" className={`${primaryButton} mt-2`}>
          Continue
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
              const res = await api.auth.googleLogin({
                credential: credentialResponse.credential,
              })
              if (res.needsOnboarding) {
                setIsGoogleSignup(true)
                setFormData({ email: res.email, userName: res.userName })
                setCurrentStep(2)
              } else {
                navigate({ to: '/dashboard' })
              }
            } catch (error) {
              console.error('Google login error:', error)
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
