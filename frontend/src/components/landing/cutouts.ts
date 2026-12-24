const files = import.meta.glob<string>(
  '../../images/landing/cutouts/*.{avif,webp}',
  { eager: true, query: '?url', import: 'default' },
)

export function cutoutUrl(file: string) {
  const url = files[`../../images/landing/cutouts/${file}`]
  if (!url) throw new Error(`Missing cut-out: ${file}`)
  return url
}

/** Space around the food in its shadow file, in the pixels of the largest cut-out. */
export const SHADOW_SIDE = 260
export const SHADOW_BELOW = 150

/**
 * Foods cut from the photographs credited in photos.ts, each with its own
 * contact shadow: the food's outline laid flat, away from the light in the
 * photograph.
 */
export const cutouts = {
  croissant: {
    alt: 'Croissant',
    widths: [640, 1080],
    width: 1080,
    height: 479,
    shadowWidth: 1600,
    shadowHeight: 277,
  },
  chicken: {
    alt: 'Sliced roasted chicken breast',
    widths: [520, 960],
    width: 960,
    height: 529,
    shadowWidth: 1480,
    shadowHeight: 283,
  },
  fries: {
    alt: 'French fries in a wire basket',
    widths: [640, 1150],
    width: 1150,
    height: 839,
    shadowWidth: 1670,
    shadowHeight: 320,
  },
  avocado: {
    alt: 'Avocado half beside a whole avocado',
    widths: [400, 698],
    width: 698,
    height: 1007,
    shadowWidth: 1218,
    shadowHeight: 340,
  },
  burger: {
    alt: 'Cheeseburger',
    widths: [560, 1000],
    width: 1000,
    height: 841,
    shadowWidth: 1520,
    shadowHeight: 320,
  },
} as const

export type CutoutName = keyof typeof cutouts
