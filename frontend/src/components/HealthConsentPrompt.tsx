import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import AccountData from '#/components/AccountData'
import Navbar from '#/components/Navbar'
import { AuthLayout, FieldError, FormAlert } from '#/components/AuthLayout'
import { api } from '#/lib/api'
import { Button, buttonVariants } from '@/components/ui/button'

export function HealthConsentPrompt({
  needsOnboarding,
}: {
  needsOnboarding: boolean
}) {
  const queryClient = useQueryClient()
  const [checked, setChecked] = useState(false)
  const [fieldError, setFieldError] = useState('')
  const [serverError, setServerError] = useState('')
  const [saving, setSaving] = useState(false)

  if (needsOnboarding) {
    return (
      <>
        <Navbar />
        <AuthLayout
          title="Finish setting up."
          intro="Kalora needs a few details about you, and your consent to use them, before it can show your log."
          align="start"
        >
          <Link
            to="/register"
            search={{ onboarding: true }}
            className={buttonVariants()}
          >
            Finish setting up
          </Link>
        </AuthLayout>
      </>
    )
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setServerError('')
    if (!checked) {
      setFieldError(
        'Kalora needs this consent to calculate your target and keep your food log',
      )
      return
    }
    setSaving(true)
    try {
      await api.auth.giveHealthConsent()
      await queryClient.invalidateQueries()
    } catch {
      setServerError("Couldn't save your consent. Try again.")
      setSaving(false)
    }
  }

  return (
    <>
      <Navbar />
      <AuthLayout
        title="One more thing."
        intro="Kalora now asks for your explicit consent before it uses your body details and the meals you log, which may count as health data."
        align="start"
      >
        <form noValidate onSubmit={submit} className="flex flex-col gap-8">
          <FormAlert message={serverError} />
          <div className="flex flex-col gap-2">
            <label className="flex cursor-pointer items-start gap-3 text-[0.9375rem] text-ink-soft">
              <input
                type="checkbox"
                name="healthConsent"
                checked={checked}
                onChange={(e) => {
                  setChecked(e.target.checked)
                  setFieldError('')
                }}
                className="peer sr-only"
                aria-invalid={fieldError ? true : undefined}
                aria-describedby={
                  fieldError ? 'health-consent-error' : undefined
                }
              />
              <span
                aria-hidden="true"
                className="mt-0.5 flex size-5 shrink-0 items-center justify-center border border-ink transition-colors duration-150 ease-soft peer-checked:bg-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ring peer-aria-invalid:border-danger after:h-1.5 after:w-2.5 after:-translate-y-px after:-rotate-45 after:border-b-2 after:border-l-2 after:border-paper after:opacity-0 after:transition-opacity after:duration-150 peer-checked:after:opacity-100"
              />
              <span>
                I explicitly consent to Kalora using my body details and the
                meals I log, which may count as health data, to calculate my
                calorie target and show my food log. I can withdraw by deleting
                my account. See the{' '}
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
            <FieldError id="health-consent-error" message={fieldError} />
          </div>
          <Button type="submit" loading={saving} className="w-full">
            Continue
          </Button>
        </form>
        <div className="mt-12">
          <p className="pb-4 text-[0.9375rem] text-ink-soft">
            If you don&apos;t want to give consent, you can download your data
            or delete your account.
          </p>
          <AccountData />
        </div>
      </AuthLayout>
    </>
  )
}
