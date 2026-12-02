import type { ReactNode, Ref } from 'react'
import { cn } from '@/lib/utils'

export function AuthLayout({
  title,
  intro,
  step,
  align = 'center',
  headingRef,
  children,
}: {
  title: string
  intro?: string
  step?: ReactNode
  align?: 'center' | 'start'
  headingRef?: Ref<HTMLHeadingElement>
  children: ReactNode
}) {
  return (
    <main id="main-content" className="pt-(--shell-header-h)">
      <div
        className={cn(
          'container-page grid animate-page-in gap-y-8 py-10 lg:grid-cols-12 lg:gap-x-10 lg:py-18',
          align === 'center' &&
            'lg:min-h-[calc(100dvh-var(--shell-header-h))] lg:content-center',
        )}
      >
        <div
          className={cn(
            'lg:col-span-5',
            align === 'start' &&
              'lg:sticky lg:top-[calc(var(--shell-header-h)+4.5rem)] lg:self-start',
          )}
        >
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="type-display text-ink outline-none"
          >
            {title}
          </h1>
          {intro ? (
            <p className="mt-4 max-w-[30ch] text-[1.0625rem] text-ink-soft">
              {intro}
            </p>
          ) : null}
          {step ? <p className="mt-6 text-base text-ink-soft">{step}</p> : null}
        </div>
        <div className="w-full max-w-md lg:col-span-5 lg:col-start-7 lg:max-w-none">
          {children}
        </div>
      </div>
    </main>
  )
}

export function FormAlert({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="border-l-[3px] border-danger pl-4 text-base font-medium text-danger empty:hidden"
    >
      {message}
    </p>
  )
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="text-[0.9375rem] font-medium text-danger">
      {message}
    </p>
  )
}
