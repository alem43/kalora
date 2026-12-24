import type { Photo } from './photos'
import { fallbackSrc, srcSet } from './photos'

const PHONE = '(max-width: 47.999rem)'

type LandingPhotoProps = {
  photo: Photo
  sizes: string
  mobileSizes?: string
  className?: string
  priority?: boolean
  decorative?: boolean
}

export function LandingPhoto({
  photo,
  sizes,
  mobileSizes = '100vw',
  className,
  priority = false,
  decorative = false,
}: LandingPhotoProps) {
  const { crop, mobile } = photo
  return (
    <picture>
      {mobile ? (
        <>
          <source
            media={PHONE}
            type="image/avif"
            srcSet={srcSet(mobile, 'avif')}
            sizes={mobileSizes}
            width={mobile.width}
            height={mobile.height}
          />
          <source
            media={PHONE}
            type="image/webp"
            srcSet={srcSet(mobile, 'webp')}
            sizes={mobileSizes}
            width={mobile.width}
            height={mobile.height}
          />
        </>
      ) : null}
      <source type="image/avif" srcSet={srcSet(crop, 'avif')} sizes={sizes} />
      <img
        src={fallbackSrc(crop)}
        srcSet={srcSet(crop, 'webp')}
        sizes={sizes}
        width={crop.width}
        height={crop.height}
        alt={decorative ? '' : photo.alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        className={className}
      />
    </picture>
  )
}
