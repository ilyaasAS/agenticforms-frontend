import { createPortal } from 'react-dom'
import { Sparkles, X } from 'lucide-react'
import { UnsplashPicker } from '../../builder/cover/UnsplashPicker'

type AiThemeImageModalProps = {
  open: boolean
  onClose: () => void
  onSelect: (imageUrl: string) => void
}

/** Modal Unsplash — choisir une image pour générer un thème IA (style Fillout). */
export function AiThemeImageModal({ open, onClose, onSelect }: AiThemeImageModalProps) {
  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="flex max-h-[min(90vh,720px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-theme-image-title"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            <h2 id="ai-theme-image-title" className="text-lg font-semibold text-slate-900">
              Choisissez une image
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Un thème sera généré en fonction de votre sélection.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1 text-xs font-semibold text-violet-600 sm:inline-flex">
              <Sparkles size={14} strokeWidth={2} aria-hidden />
              Concepteur de thèmes IA
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Fermer"
            >
              <X size={18} strokeWidth={2} />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden">
          <UnsplashPicker
            active={open}
            onSelect={(imageUrl) => {
              onSelect(imageUrl)
              onClose()
            }}
          />
        </div>
      </div>
    </div>,
    document.body,
  )
}
