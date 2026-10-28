import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react'

export const inputClass =
  'h-12 w-full rounded-xl border border-line bg-white px-4 text-ink outline-none transition-[border-color,box-shadow] placeholder:text-muted/55 focus:border-pine focus:ring-4 focus:ring-leaf/25 aria-[invalid=true]:border-error aria-[invalid=true]:ring-error/10'

export const primaryButton =
  'inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-skin px-5 font-semibold text-white transition-colors hover:bg-pine active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60'

export const secondaryButton =
  'inline-flex h-12 w-full items-center justify-center rounded-xl border border-line bg-white px-5 font-semibold text-ink transition-colors hover:border-pine/40'

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
  hint?: ReactNode
}

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, error, hint, id, ...props },
  ref,
) {
  const autoId = useId()
  const inputId = id ?? autoId
  const errorId = `${inputId}-error`
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={inputId} className="text-sm font-semibold">
          {label}
        </label>
        {hint && <span className="text-sm text-muted">{hint}</span>}
      </div>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={inputClass}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-sm text-error">
          {error}
        </p>
      )}
    </div>
  )
})

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string
  error?: string
}

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(
  function SelectField({ label, error, id, children, ...props }, ref) {
    const autoId = useId()
    const selectId = id ?? autoId
    const errorId = `${selectId}-error`
    return (
      <div>
        <label htmlFor={selectId} className="mb-1.5 block text-sm font-semibold">
          {label}
        </label>
        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={inputClass}
          {...props}
        >
          {children}
        </select>
        {error && (
          <p id={errorId} role="alert" className="mt-1.5 text-sm text-error">
            {error}
          </p>
        )}
      </div>
    )
  },
)

export function FormError({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-error/20 bg-error-soft px-4 py-3 text-sm text-error"
    >
      {children}
    </div>
  )
}
