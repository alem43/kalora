import { useEffect, useRef } from 'react'
import { MOTION_QUERY, everyFrame } from '#/lib/stage'

type Grain = {
  x: number
  y: number
  r: number
  fall: number
  drift: number
  sway: number
  end: number
  alpha: number
}

const SHOWER = 4.5 // seconds
const PER_SECOND = 70
const SHAKE = 90
const FADE = 60 // px above where a grain lands

/**
 * Powdered sugar over the closing photograph. It falls for a few seconds when
 * the scene arrives, and again when a button in the scene is pointed at. No
 * frame is drawn once the last grain has landed.
 */
export function SugarFall({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const scene = canvas?.parentElement
    const ctx = canvas?.getContext('2d')
    if (!canvas || !scene || !ctx) return
    const media = window.matchMedia(MOTION_QUERY)

    let grains: Array<Grain> = []
    let width = 0
    let height = 0
    let pouring = 0
    let owed = 0
    let stop: (() => void) | undefined

    const add = (y: number) => {
      const near = Math.random() ** 3
      grains.push({
        x: Math.random() * width,
        y,
        r: 0.6 + near * 1.7,
        fall: 95 + near * 120 + Math.random() * 40,
        drift: 6 + Math.random() * 14,
        sway: Math.random() * Math.PI * 2,
        end: height * (0.5 + Math.random() * 0.4),
        alpha: 0.35 + near * 0.55,
      })
    }

    const draw = (dt: number) => {
      if (pouring > 0) {
        pouring -= dt
        owed += dt * PER_SECOND
        for (; owed >= 1; owed--) add(-4)
      }
      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = '#fafcf8'
      grains = grains.filter((g) => g.y < g.end)
      for (const g of grains) {
        g.y += g.fall * dt
        g.sway += dt * 1.6
        g.x += (Math.sin(g.sway) * 8 - g.drift) * dt
        ctx.globalAlpha =
          g.alpha * Math.min(1, Math.max(0, (g.end - g.y) / FADE))
        ctx.beginPath()
        ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2)
        ctx.fill()
      }
      if (pouring <= 0 && grains.length === 0) {
        stop?.()
        stop = undefined
      }
    }

    const start = () => {
      if (!media.matches) return
      if (!stop) {
        const ratio = Math.min(2, window.devicePixelRatio)
        width = canvas.clientWidth
        height = canvas.clientHeight
        canvas.width = width * ratio
        canvas.height = height * ratio
        ctx.scale(ratio, ratio)
        stop = everyFrame(draw)
      }
    }
    const shake = (event: Event) => {
      const button = (event.target as Element).closest('a, button')
      const from = (event as PointerEvent).relatedTarget as Node | null
      if (!button || (from && button.contains(from))) return
      start()
      if (stop && grains.length < 420)
        for (let i = 0; i < SHAKE; i++) add(-Math.random() * height * 0.35)
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          pouring = SHOWER
          start()
        } else {
          pouring = 0
          grains = []
          ctx.clearRect(0, 0, width, height)
          stop?.()
          stop = undefined
        }
      },
      { rootMargin: '-25% 0px' },
    )
    observer.observe(scene)
    scene.addEventListener('pointerover', shake)
    scene.addEventListener('focusin', shake)
    return () => {
      observer.disconnect()
      scene.removeEventListener('pointerover', shake)
      scene.removeEventListener('focusin', shake)
      stop?.()
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" className={className} />
}
