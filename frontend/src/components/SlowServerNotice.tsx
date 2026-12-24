import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

const DELAY_MS = 5000

export function SlowServerNotice({
  waiting,
  className,
}: {
  waiting: boolean
  className?: string
}) {
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    if (!waiting) {
      setSlow(false)
      return
    }
    const timer = setTimeout(() => setSlow(true), DELAY_MS)
    return () => clearTimeout(timer)
  }, [waiting])

  return (
    <p
      role="status"
      className={cn(
        'text-[0.9375rem] text-ink-soft',
        !slow && 'sr-only',
        className,
      )}
    >
      {slow
        ? 'Starting the server. After a quiet spell this can take up to a minute.'
        : null}
    </p>
  )
}

export default SlowServerNotice
