import { useEffect, useRef, useState } from 'react'

/** Eases a displayed number towards `value` when it changes. Jumps when the user prefers reduced motion. */
export function useAnimatedNumber(value: number, duration = 500) {
  const [display, setDisplay] = useState(value)
  const current = useRef(value)

  useEffect(() => {
    const start = current.current
    if (start === value) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      current.current = value
      setDisplay(value)
      return
    }
    const t0 = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const progress = Math.min(1, (now - t0) / duration)
      const next = start + (value - start) * (1 - (1 - progress) ** 3)
      current.current = next
      setDisplay(next)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, duration])

  return Math.round(display)
}
