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
  /** A different crop for phones. */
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

// Unsplash License. Fries: @mitchel3uo, unsplash.com/photos/ChXHveqrb28. Mirrored.
export const fries: Photo = {
  alt: 'French fries in a wire basket on a wooden table',
  crop: {
    name: 'fries-wide',
    widths: [960, 1600, 2400],
    width: 2400,
    height: 1600,
  },
  mobile: {
    name: 'fries-crop',
    widths: [720, 1200],
    width: 1200,
    height: 1000,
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

// Unsplash License. Avocado: @marinesin, unsplash.com/photos/EV8w8HA4Zpw.
export const avocado: Photo = {
  alt: 'An avocado half beside a whole avocado on dark wood',
  crop: {
    name: 'avocado',
    widths: [720, 1200],
    width: 1200,
    height: 1500,
  },
}

/*
 * The cut-outs in images/landing/cutouts come from the same four photographs.
 * The chicken is from the Pexels License: @alleksana,
 * pexels.com/photo/sliced-brown-meat-on-black-surface-6107766. The slate board
 * is the one under the burger, with the burger painted out.
 */
