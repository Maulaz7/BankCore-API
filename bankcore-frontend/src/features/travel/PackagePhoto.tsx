import { cx } from '@/utils/cx'
import styles from './PackagePhoto.module.css'
import type { TravelPackage } from './types'

const files = import.meta.glob<string>('./images/*.webp', { eager: true, import: 'default' })

type PackagePhotoProps = {
  travelPackage: TravelPackage
  /** Width on screen, so the browser picks the right file. */
  sizes: string
  /** For photos at the top of the page. The others load when they get close to the screen. */
  eager?: boolean
  className?: string
}

export function PackagePhoto({ travelPackage, sizes, eager, className }: PackagePhotoProps) {
  const small = files[`./images/${travelPackage.slug}-640.webp`]
  const large = files[`./images/${travelPackage.slug}-1280.webp`]

  return (
    // `loading` and `sizes` come before `src`: some browsers start the download when they see it
    <img
      loading={eager ? 'eager' : 'lazy'}
      sizes={sizes}
      srcSet={`${small} 640w, ${large} 1280w`}
      src={large}
      width={1280}
      height={800}
      alt={travelPackage.photo.alt}
      className={cx(styles.photo, className)}
    />
  )
}
