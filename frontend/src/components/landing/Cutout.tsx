import type { CSSProperties } from 'react'
import { SHADOW_BELOW, SHADOW_SIDE, cutoutUrl, cutouts } from './cutouts'
import type { CutoutName } from './cutouts'
import { cn } from '@/lib/utils'

const set = (name: string, widths: ReadonlyArray<number>, type: string) =>
  widths.map((w) => `${cutoutUrl(`${name}-${w}.${type}`)} ${w}w`).join(', ')

/**
 * A food standing on whatever is below it. The box is exactly the food, so its
 * bottom edge is where the food touches the table. Set the width with
 * `className` or `style`.
 */
export function Cutout({
  name,
  sizes,
  shadow = 1,
  decorative = false,
  loading = 'lazy',
  className,
  style,
}: {
  name: CutoutName
  sizes: string
  /** Shadow strength, 0 to 1. */
  shadow?: number
  decorative?: boolean
  loading?: 'lazy' | 'eager'
  className?: string
  style?: CSSProperties
}) {
  const c = cutouts[name]
  const pct = (px: number, of: number) => `${(px / of) * 100}%`
  return (
    <span
      className={cn('block', className)}
      style={{ aspectRatio: `${c.width} / ${c.height}`, ...style }}
    >
      {/* Its own box, so callers can position the outer one freely. */}
      <span className="relative block size-full">
        <img
          src={cutoutUrl(`${name}-shadow.webp`)}
          alt=""
          width={c.shadowWidth}
          height={c.shadowHeight}
          loading={loading}
          decoding="async"
          data-shadow=""
          className="pointer-events-none absolute h-auto max-w-none"
          style={{
            opacity: shadow,
            width: pct(c.shadowWidth, c.width),
            left: pct(-SHADOW_SIDE, c.width),
            bottom: pct(-SHADOW_BELOW, c.height),
          }}
        />
        <picture data-food="" className="block size-full">
          <source
            type="image/avif"
            srcSet={set(name, c.widths, 'avif')}
            sizes={sizes}
          />
          <img
            src={cutoutUrl(`${name}-${c.widths[0]}.webp`)}
            srcSet={set(name, c.widths, 'webp')}
            sizes={sizes}
            width={c.width}
            height={c.height}
            alt={decorative ? '' : c.alt}
            loading={loading}
            decoding="async"
            className="absolute inset-0 size-full max-w-none"
          />
        </picture>
      </span>
    </span>
  )
}

/** The slate board from the hero photograph, empty. */
export function Slate({
  sizes,
  className,
}: {
  sizes: string
  className?: string
}) {
  return (
    <span className={cn('block aspect-[1700/214]', className)}>
      <span className="relative block size-full">
        <span className="absolute inset-x-[3%] top-[70%] h-[38%] rounded-[50%] bg-ink-deep/60 blur-[0.75rem]" />
        <picture>
          <source
            type="image/avif"
            srcSet={set('slate', [900, 1700], 'avif')}
            sizes={sizes}
          />
          <img
            src={cutoutUrl('slate-900.webp')}
            srcSet={set('slate', [900, 1700], 'webp')}
            sizes={sizes}
            alt=""
            width={1700}
            height={214}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full max-w-none"
          />
        </picture>
      </span>
    </span>
  )
}
