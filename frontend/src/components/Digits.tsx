import { cn } from '@/lib/utils'

const STRIP = [...'0123456789']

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
          const key = value.length - i
          if (!STRIP.includes(char))
            return (
              <span key={key} className="digit-cell w-[0.2em]">
                {char}
              </span>
            )
          return (
            <span key={key} className="digit-roll digit-cell">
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
