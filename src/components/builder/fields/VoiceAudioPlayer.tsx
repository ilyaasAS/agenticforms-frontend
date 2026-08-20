import { useEffect, useRef, useState } from 'react'

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const

type VoiceAudioPlayerProps = {
  src: string
  className?: string
  /** Style discret pour le formulaire public (thème clair). */
  mutedLabelColor?: string
  /** Nom de fichier proposé au téléchargement. */
  downloadName?: string
}

function extensionFromSrc(src: string): string {
  if (src.startsWith('data:audio/wav') || src.includes('audio/wav')) return 'wav'
  if (src.startsWith('data:audio/mp4') || src.includes('audio/mp4')) return 'm4a'
  if (src.startsWith('data:audio/mpeg') || src.includes('audio/mpeg')) return 'mp3'
  return 'webm'
}

async function downloadAudio(src: string, fileName: string) {
  const anchor = document.createElement('a')
  anchor.download = fileName
  anchor.rel = 'noopener'
  try {
    if (src.startsWith('blob:') || src.startsWith('data:')) {
      anchor.href = src
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      return
    }
    const response = await fetch(src)
    const blob = await response.blob()
    const objectUrl = URL.createObjectURL(blob)
    anchor.href = objectUrl
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000)
  } catch {
    window.open(src, '_blank', 'noopener,noreferrer')
  }
}

/** Lecteur audio avec vitesse + téléchargement (menu natif Chrome incomplet). */
export function VoiceAudioPlayer({
  src,
  className = 'w-full max-w-md',
  mutedLabelColor,
  downloadName,
}: VoiceAudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [speed, setSpeed] = useState(1)
  const fileName =
    downloadName?.trim() || `enregistrement-vocal.${extensionFromSrc(src)}`
  const labelColor = mutedLabelColor ?? undefined

  useEffect(() => {
    const el = audioRef.current
    if (el) el.playbackRate = speed
  }, [speed, src])

  return (
    <div className={`space-y-2 ${className}`}>
      <audio
        ref={audioRef}
        key={src}
        controls
        preload="metadata"
        src={src}
        className="w-full"
        onLoadedMetadata={(event) => {
          event.currentTarget.playbackRate = speed
        }}
      >
        Lecture audio non supportée.
      </audio>
      <div
        className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs"
        style={{ color: labelColor }}
      >
        <label className="flex items-center gap-2">
          <span className={labelColor ? undefined : 'text-slate-500'}>Vitesse</span>
          <select
            value={String(speed)}
            onChange={(event) => setSpeed(Number(event.target.value))}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800"
            aria-label="Vitesse de lecture"
          >
            {SPEED_OPTIONS.map((rate) => (
              <option key={rate} value={rate}>
                {rate === 1 ? '1× (normale)' : `${rate}×`}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => void downloadAudio(src, fileName)}
          className={`font-medium underline-offset-2 hover:underline ${
            labelColor ? '' : 'text-slate-700'
          }`}
        >
          Télécharger
        </button>
      </div>
    </div>
  )
}
