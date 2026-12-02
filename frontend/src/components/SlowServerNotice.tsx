import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

// The API runs on a free hosting plan that stops the server after a quiet
// spell; the next request waits while it starts again, often half a minute.
const DELAY_MS = 5000

/** Explains a long wait once a request has been pending for a few seconds. */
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
