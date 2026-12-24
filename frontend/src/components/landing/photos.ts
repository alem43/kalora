const files = import.meta.glob<string>('../../images/landing/*.{avif,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
})

function fileUrl(file: string) {
  const url = files[`../../images/landing/${file}`]
  if (!url) throw new Error(`Missing landing image: ${file}`)
  return url
}

export type PhotoCrop = {
  name: string
  widths: ReadonlyArray<number>
  width: number
  height: number
}

export type Photo = {
  alt: string
  crop: PhotoCrop
  mobile?: PhotoCrop
}

export function srcSet(crop: PhotoCrop, format: 'avif' | 'webp') {
  return crop.widths
    .map((w) => `${fileUrl(`${crop.name}-${w}.${format}`)} ${w}w`)
    .join(', ')
}

export function fallbackSrc(crop: PhotoCrop) {
  return fileUrl(`${crop.name}-${crop.widths[1] ?? crop.widths[0]}.webp`)
}

// Unsplash License. Burger: @rajasekhar21, unsplash.com/photos/xy1fvDqE3R4.
export const burger: Photo = {
  alt: 'A cheeseburger on a slate board in a dimly lit restaurant',
  crop: {
    name: 'burger-wide',
    widths: [960, 1600, 2400],
    width: 2400,
    height: 1600,
  },
  mobile: {
    name: 'burger-tall',
    widths: [640, 1080],
    width: 1080,
    height: 1800,
  },
}

// Unsplash License. Croissants: @picoftasty, unsplash.com/photos/m9pzwmxm2rk.
export const croissant: Photo = {
  alt: 'Two croissants on slate under falling sugar',
  crop: {
    name: 'croissant',
    widths: [720, 1200],
    width: 1200,
    height: 1500,
  },
}

// Unsplash License. Fries: @mitchel3uo, unsplash.com/photos/ChXHveqrb28. Mirrored.
// Unsplash License. Avocado: @marinesin, unsplash.com/photos/EV8w8HA4Zpw.
/*
 * The cut-outs in images/landing/cutouts come from the same four photographs.
 * The chicken is from the Pexels License: @alleksana,
 * pexels.com/photo/sliced-brown-meat-on-black-surface-6107766. The slate board
 * is the one under the burger, with the burger painted out.
 */

export const PHONE = '(max-width: 47.999rem)'

export const HERO_SIZES =
  '(min-width: 64rem) min(62vw, max(38rem, 108vh - 5rem)), 100vw'

export const heroPreloads = [
  { crop: burger.mobile!, media: PHONE, imageSizes: '100vw' },
  { crop: burger.crop, media: '(min-width: 48rem)', imageSizes: HERO_SIZES },
].map(({ crop, media, imageSizes }) => ({
  rel: 'preload',
  as: 'image',
  type: 'image/avif',
  media,
  imageSrcSet: srcSet(crop, 'avif'),
  imageSizes,
  fetchPriority: 'high' as const,
}))
