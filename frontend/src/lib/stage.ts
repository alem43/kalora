export const MOTION_QUERY = '(prefers-reduced-motion: no-preference)'
export const STAGE_QUERY = `(min-width: 48rem) and (min-height: 34rem) and (min-aspect-ratio: 1/1) and ${MOTION_QUERY}`

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const range = (v: number, a: number, b: number) =>
  clamp01((v - a) / (b - a))
export const smooth = (t: number) => t * t * (3 - 2 * t)
export const easeOut = (t: number) => 1 - (1 - t) ** 3

export type Frame = {
  p: number
  top: number
  vw: number
  vh: number
}

type Stage = {
  el: HTMLElement
  render: (frame: Frame) => void
  last: string
}

const visible = new Set<Stage>()
const tasks = new Set<(dt: number) => void>()
let frame = 0
let before = 0

function tick(now: number) {
  const vw = document.documentElement.clientWidth
  const vh = window.innerHeight
  const reads = [...visible].map((stage) => ({
    stage,
    rect: stage.el.getBoundingClientRect(),
  }))
  for (const { stage, rect } of reads) {
    const key = `${rect.top}|${rect.height}|${vw}|${vh}`
    if (key === stage.last) continue
    stage.last = key
    const p = clamp01(-rect.top / Math.max(1, rect.height - vh))
    stage.render({ p, top: rect.top, vw, vh })
  }
  const dt = Math.min(0.05, before ? (now - before) / 1000 : 0)
  for (const task of tasks) task(dt)
  const running = visible.size > 0 || tasks.size > 0
  before = running ? now : 0
  frame = running ? requestAnimationFrame(tick) : 0
}

export function everyFrame(task: (dt: number) => void) {
  tasks.add(task)
  frame ||= requestAnimationFrame(tick)
  return () => {
    tasks.delete(task)
  }
}

function drive(el: HTMLElement, render: Stage['render']) {
  const stage: Stage = { el, render, last: '' }
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      visible.add(stage)
      frame ||= requestAnimationFrame(tick)
    } else {
      visible.delete(stage)
    }
  })
  observer.observe(el)
  return () => {
    observer.disconnect()
    visible.delete(stage)
  }
}

export function driveWhen(
  query: string,
  el: HTMLElement,
  render: Stage['render'],
  reset?: () => void,
) {
  const media = window.matchMedia(query)
  let stop: (() => void) | undefined
  const sync = () => {
    if (media.matches) stop ??= drive(el, render)
    else if (stop) {
      stop()
      stop = undefined
      reset?.()
    }
  }
  sync()
  media.addEventListener('change', sync)
  return () => {
    media.removeEventListener('change', sync)
    stop?.()
  }
}

export function revealOnScroll(root: HTMLElement) {
  if (!window.matchMedia(MOTION_QUERY).matches) return
  const waiting = [
    ...root.querySelectorAll<HTMLElement>('[data-reveal]'),
  ].filter((el) => el.getBoundingClientRect().top > window.innerHeight)
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue
        ;(target as HTMLElement).dataset.reveal = 'shown'
        observer.unobserve(target)
      }
    },
    { rootMargin: '0px 0px -12% 0px' },
  )
  for (const el of waiting) {
    el.dataset.reveal = 'wait'
    observer.observe(el)
  }
  return () => {
    observer.disconnect()
    for (const el of waiting) el.dataset.reveal = 'shown'
  }
}
