import { cn } from '@/lib/utils'

/** A number in Amarante with one fixed-width cell per digit, so it can count without shaking. */
export function Digits({
  value,
  className,
}: {
  value: string
  className?: string
}) {
  return (
    <span className={cn('display whitespace-nowrap', className)}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">
        {[...value].map((char, i) => (
          <span
            // Counted from the right, so a digit keeps its cell when the number grows.
            key={value.length - i}
            className={cn('digit-cell', char === ',' && 'w-[0.2em]')}
          >
            {char}
          </span>
        ))}
      </span>
    </span>
  )
}
