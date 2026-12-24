import { cn } from '@/lib/utils'

const STRIP = [...'0123456789']

/**
 * A number in Amarante with one fixed-width cell per digit, so it can count
 * without shaking. When the number changes, each digit rolls to its new place.
 */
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
        {[...value].map((char, i) => {
          // Counted from the right, so a digit keeps its cell when the number grows.
          const key = value.length - i
          if (!STRIP.includes(char))
            return (
              <span key={key} className="digit-cell w-[0.2em]">
                {char}
              </span>
            )
          return (
            <span key={key} className="digit-roll digit-cell">
              {/* Holds the width and the baseline; the strip rolls over it. */}
              <span className="invisible">0</span>
              <span>
                <span style={{ transform: `translateY(-${char}0%)` }}>
                  {STRIP.map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </span>
              </span>
            </span>
          )
        })}
      </span>
    </span>
  )
}
