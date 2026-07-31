import { useEffect, useState } from 'react'
import { isMediaProxyUrl, mediaProxyUrl } from '../../../api/mediaApi'

type SafeCoverImageProps = {
  src: string
  alt?: string
  className?: string
  /** Conteneur pour mode cover absolu (sidebar). */
  fill?: boolean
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
  onPermanentError,
}: SafeCoverImageProps) {
  const [displaySrc, setDisplaySrc] = useState(src)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setDisplaySrc(src)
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
      referrerPolicy="no-referrer"
      onError={() => {
        if (!isMediaProxyUrl(displaySrc) && !isMediaProxyUrl(src)) {
          setDisplaySrc(mediaProxyUrl(src))
          return
        }
        setFailed(true)
        onPermanentError?.()
      }}
    />
  )
}
