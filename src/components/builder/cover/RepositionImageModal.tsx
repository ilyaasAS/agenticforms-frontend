import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import type { CoverImagePosition } from '../../dashboard/forms/formData'
import {
  COVER_IMAGE_SCALE_MAX,
  COVER_IMAGE_SCALE_MIN,
} from '../../dashboard/forms/formData'
import { coverMediaObjectStyle, normalizeCoverImagePosition } from './coverImagePosition'

type RepositionImageModalProps = {
  open: boolean
  imageUrl: string
  initialPosition?: CoverImagePosition | null
  onClose: () => void
  onConfirm: (position: CoverImagePosition) => void
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

/**
 * Modale Fillout FR : image plein cadre, glisser pour repositionner + zoom.
 */
export function RepositionImageModal({
  open,
  imageUrl,
  initialPosition,
  onClose,
  onConfirm,
}: RepositionImageModalProps) {
  const titleId = useId()
  const stageRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    originX: number
    originY: number
  } | null>(null)

  const [position, setPosition] = useState<CoverImagePosition>(() =>
    normalizeCoverImagePosition(initialPosition),
  )

  useEffect(() => {
    if (!open) return
    setPosition(normalizeCoverImagePosition(initialPosition))
  }, [initialPosition, open, imageUrl])

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, open])

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      event.preventDefault()
      const stage = stageRef.current
      if (!stage) return
      stage.setPointerCapture(event.pointerId)
      dragRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originX: position.x,
        originY: position.y,
      }
    },
    [position.x, position.y],
  )

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current
      const stage = stageRef.current
      if (!drag || drag.pointerId !== event.pointerId || !stage) return
      const rect = stage.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      const dx = event.clientX - drag.startX
      const dy = event.clientY - drag.startY
      const sensitivity = 100 / Math.max(position.scale, 1)
      setPosition((prev) => ({
        ...prev,
        x: clamp(drag.originX - (dx / rect.width) * sensitivity, 0, 100),
        y: clamp(drag.originY - (dy / rect.height) * sensitivity, 0, 100),
      }))
    },
    [position.scale],
  )

  const endDrag = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    try {
      stageRef.current?.releasePointerCapture(event.pointerId)
    } catch {
      // ignore
    }
  }, [])

  if (!open) return null

  const scaleLabel = `${position.scale.toFixed(1).replace(/\.0$/, '')}×`

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 id={titleId} className="text-base font-semibold text-slate-900">
            Changer la position de l&apos;image
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fermer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-1 px-4 py-3">
          <p className="text-sm text-slate-500">Faites glisser pour repositionner l&apos;image</p>
          <div className="flex items-center gap-3 pt-1">
            <label htmlFor="cover-zoom-slider" className="shrink-0 text-xs font-medium text-slate-600">
              Zoom
            </label>
            <input
              id="cover-zoom-slider"
              type="range"
              min={COVER_IMAGE_SCALE_MIN}
              max={COVER_IMAGE_SCALE_MAX}
              step={0.05}
              value={position.scale}
              onChange={(event) => {
                const scale = clamp(Number(event.target.value), COVER_IMAGE_SCALE_MIN, COVER_IMAGE_SCALE_MAX)
                setPosition((prev) => ({ ...prev, scale }))
              }}
              className="h-1.5 w-full cursor-pointer accent-zinc-900"
            />
            <span className="w-8 shrink-0 text-right text-xs font-semibold tabular-nums text-slate-700">
              {scaleLabel}
            </span>
          </div>
        </div>

        <div className="px-4 pb-4">
          <div
            ref={stageRef}
            className="relative mx-auto aspect-[16/10] w-full cursor-grab touch-none overflow-hidden rounded-xl bg-slate-900 active:cursor-grabbing"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <img
              src={imageUrl}
              alt=""
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
              style={coverMediaObjectStyle(position)}
              referrerPolicy="no-referrer"
            />
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-[11px] font-medium text-white">
              {Math.round(position.x)}% · {Math.round(position.y)}% · {scaleLabel}
            </div>
          </div>
          {position.scale <= 1.01 ? (
            <p className="mt-2 text-center text-[11px] text-slate-400">
              Augmentez le zoom pour plus de liberté de déplacement
            </p>
          ) : null}
        </div>

        <div className="flex justify-end border-t border-slate-100 px-4 py-3">
          <button
            type="button"
            onClick={() => onConfirm(normalizeCoverImagePosition(position))}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            Terminé
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
