import { useEffect, useState, type CSSProperties } from 'react'
import {
  absoluteMediaUrl,
  isMediaFileUrl,
  isMediaProxyUrl,
  mediaProxyUrl,
} from '../../../api/mediaApi'

type SafeCoverImageProps = {
  src: string
  alt?: string
  className?: string
  /** Conteneur pour mode cover absolu (sidebar). */
  fill?: boolean
  style?: CSSProperties
  onPermanentError?: () => void
}

/**
 * Affiche une image distante ; en cas d’échec hotlink/CORS, bascule sur le proxy backend.
 * Si le proxy échoue aussi, masque l’image (pas d’icône cassée).
 */
export function SafeCoverImage({
  src,
  alt = '',
  className = '',
  fill = false,
  style,
  onPermanentError,
}: SafeCoverImageProps) {
  const resolvedSrc = absoluteMediaUrl(src)
  const [displaySrc, setDisplaySrc] = useState(resolvedSrc)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setDisplaySrc(absoluteMediaUrl(src))
    setFailed(false)
  }, [src])

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-slate-100 text-center text-xs text-slate-400 ${
          fill ? 'absolute inset-0' : className
        }`}
      >
        Image indisponible
      </div>
    )
  }

  return (
    <img
      src={displaySrc}
      alt={alt}
      className={fill ? `absolute inset-0 h-full w-full object-cover ${className}` : className}
      style={style}
      referrerPolicy="no-referrer"
      onError={() => {
        const current = displaySrc
        // data / blob / fichiers déjà hébergés : pas de proxy
        if (
          current.startsWith('data:') ||
          current.startsWith('blob:') ||
          isMediaFileUrl(current) ||
          isMediaProxyUrl(current)
        ) {
          setFailed(true)
          onPermanentError?.()
          return
        }
        if (!isMediaProxyUrl(src) && /^https?:\/\//i.test(src)) {
          setDisplaySrc(mediaProxyUrl(src))
          return
        }
        setFailed(true)
        onPermanentError?.()
      }}
    />
  )
}
