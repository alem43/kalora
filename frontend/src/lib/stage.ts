/**
 * Scroll-driven stages: native scrolling, `position: sticky` and one
 * requestAnimationFrame loop that runs only while a stage is on screen. Stages
 * write transforms and opacity straight to their elements, so nothing scrolls
 * through React state.
 */

/** Same conditions as the `motion:` and `stage:` variants in styles.css. */
export const MOTION_QUERY = '(prefers-reduced-motion: no-preference)'
export const STAGE_QUERY = `(min-width: 48rem) and (min-height: 34rem) and (min-aspect-ratio: 1/1) and ${MOTION_QUERY}`

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Where `v` sits between `a` and `b`, from 0 to 1. */
export const range = (v: number, a: number, b: number) =>
  clamp01((v - a) / (b - a))
export const smooth = (t: number) => t * t * (3 - 2 * t)
export const easeOut = (t: number) => 1 - (1 - t) ** 3

export type Frame = {
  /** 0 when the stage reaches the top of the viewport, 1 when it lets go. */
  p: number
  /** Distance from the viewport top to the stage top, in px. */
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
  // Read every position first, then write.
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
  // Seconds since the last frame, short enough that a pause is not a jump.
  const dt = Math.min(0.05, before ? (now - before) / 1000 : 0)
  for (const task of tasks) task(dt)
  const running = visible.size > 0 || tasks.size > 0
  before = running ? now : 0
  frame = running ? requestAnimationFrame(tick) : 0
}

/** Calls `task` on every frame of the shared loop until the returned function is called. */
export function everyFrame(task: (dt: number) => void) {
  tasks.add(task)
  frame ||= requestAnimationFrame(tick)
  return () => {
    tasks.delete(task)
  }
}

/** Calls `render` while `el` is on screen and has moved. Returns a cleanup. */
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

/**
 * Drives `el` only while `query` matches, and calls `reset` when it stops
 * matching, for example when the window narrows or reduced motion is turned on.
 */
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

/** Fades in each `[data-reveal]` inside `root` once, when it is scrolled to. */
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
