import { useEffect, useRef } from 'react'
import { MOTION_QUERY, driveWhen, range, smooth } from '#/lib/stage'
import { cn } from '@/lib/utils'
import { Actions } from './Actions'
import { LandingPhoto } from './LandingPhoto'
import { burger } from './photos'

const heroHeight =
  'min-h-[max(40rem,calc(100svh-var(--shell-header-h)))] md:min-h-[max(42rem,calc(100svh-var(--shell-header-h)))] lg:min-h-[max(35rem,calc(100svh-var(--shell-header-h)))]'

/**
 * The hero holds for 40svh of extra scroll. Over it the burger comes slightly
 * forward, the headline drifts up at a fraction of the scroll speed, and then
 * the burger's log line appears.
 */
export function Hero() {
  const section = useRef<HTMLElement>(null)
  const photo = useRef<HTMLDivElement>(null)
  const headline = useRef<HTMLHeadingElement>(null)
  const log = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const el = section.current
    if (!el) return
    const write = (p: number, line: number) => {
      if (!photo.current || !headline.current || !log.current) return
      photo.current.style.transform = `scale(${1 + p * 0.04})`
      headline.current.style.transform = `translate3d(0, ${p * -1.25}rem, 0)`
      log.current.style.opacity = String(line)
      log.current.style.transform = `translate3d(0, ${(1 - line) * 0.75}rem, 0)`
    }
    return driveWhen(
      MOTION_QUERY,
      el,
      ({ top, vh }) => {
        const header = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
        const p = range(header - top, 0, vh * 0.4)
        write(smooth(p), range(p, 0.45, 0.8))
      },
      () => write(0, 1),
    )
  }, [])

  return (
    <section
      ref={section}
      aria-labelledby="hero-heading"
      className="relative scroll-mt-(--shell-header-h) bg-night text-paper motion:after:block motion:after:h-[40svh]"
    >
      <div
        className={cn(
          'sticky top-(--shell-header-h) isolate overflow-hidden bg-night',
          heroHeight,
        )}
      >
        {/* Scales from the foot of the burger, so it grows towards the reader. In a
            short window the photo is smaller, so the burger stays clear of the headline. */}
        <div
          ref={photo}
          className="absolute inset-0 origin-[50%_72%] lg:origin-[72%_92%] [&>*]:origin-[50%_72%] [&>*]:animate-settle"
        >
          <LandingPhoto
            photo={burger}
            priority
            decorative
            sizes="(min-width: 64rem) 62vw, 100vw"
            mobileSizes="100vw"
            className="absolute inset-0 size-full object-cover object-[50%_58%] lg:inset-auto lg:right-[-4%] lg:bottom-[-4%] lg:h-auto lg:w-[min(62%,calc(max(35rem,100svh-var(--shell-header-h))*1.084))] lg:[mask-composite:intersect] lg:[mask-image:linear-gradient(90deg,transparent,#000_30%),linear-gradient(180deg,transparent,#000_25%)]"
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[1] bg-[linear-gradient(180deg,rgb(10_7_6/0.7)_0%,rgb(10_7_6/0.15)_34%,rgb(10_7_6/0)_52%,rgb(10_7_6/0.8)_100%)] lg:bg-[linear-gradient(180deg,rgb(10_7_6/0.45)_0%,rgb(10_7_6/0)_36%,rgb(10_7_6/0)_64%,rgb(10_7_6/0.55)_100%)]"
        />

        <div
          className={cn(
            'relative z-10 container-page flex flex-col justify-between pt-9 pb-7 md:pt-14 md:pb-12',
            heroHeight,
          )}
        >
          <div className="relative">
            {/* 0.9 of the old size on the same line pitch: Amarante runs wider. */}
            <h1
              ref={headline}
              id="hero-heading"
              className="display [text-shadow:0_1px_24px_rgb(0_0_0/0.35)] max-w-[16ch] text-[min(13vw,clamp(2.925rem,0.81rem+5.94vw,7.425rem))] leading-none lg:text-[min(clamp(2.925rem,0.81rem+5.94vw,7.425rem),max(4.75rem,13.2svh))] md:max-w-none"
            >
              <span className="block animate-line-in">Enjoy your food.</span>
              <span className="block animate-line-in text-paper/60 [animation-delay:120ms]">
                Understand it.
              </span>
              <span className="block animate-line-in text-leaf [animation-delay:240ms]">
                Make it fit{' '}
                <span className="whitespace-nowrap">your goals.</span>
              </span>
            </h1>
            <p
              ref={log}
              className="absolute top-full left-0 mt-1 text-base font-medium whitespace-nowrap text-paper [text-shadow:0_1px_12px_rgb(0_0_0/0.8)] motion:opacity-0 md:mt-4 md:text-xl lg:right-0 lg:left-auto lg:mt-[clamp(0rem,4vw,3.5rem)]"
            >
              7:40 PM · Cheeseburger · 220 g · 651 kcal
            </p>
          </div>

          <div className="mt-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div className="animate-line-in [animation-delay:380ms]">
              <p className="max-w-[21.25rem] text-[1.125rem] [text-shadow:0_1px_16px_rgb(0_0_0/0.45)] leading-[1.45] text-paper/90 md:max-w-[25.5rem] md:text-[1.25rem]">
                Kalora logs what you eat with its time, grams and calories, so
                the food you love fits the goals you set.
              </p>
              <div className="mt-6">
                <Actions />
              </div>
            </div>
            <p className="hidden text-right text-[0.9375rem] [text-shadow:0_1px_16px_rgb(0_0_0/0.45)] leading-[1.6] text-paper/70 md:block">
              Burger, fries, croissant or avocado.
              <span className="block text-paper">
                Every food is logged the same way.
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
