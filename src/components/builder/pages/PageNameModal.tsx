import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { PageTypeGlyph } from './pageTypeIcons'
import {
  PAGE_NAME_FALLBACKS,
  PAGE_NAME_MODAL_TITLES,
  type PageNameModalType,
} from './pageNameDefaults'

type PageNameModalProps = {
  type: PageNameModalType
  initialTitle?: string
  onCancel: () => void
  onContinue: (title: string) => void
}

export function PageNameModal({
  type,
  initialTitle,
  onCancel,
  onContinue,
}: PageNameModalProps) {
  const titleId = useId()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const fallback = PAGE_NAME_FALLBACKS[type]
  const [title, setTitle] = useState(initialTitle ?? fallback)

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  useEffect(() => {
    const input = inputRef.current
    if (!input) return
    input.focus()
    input.select()
  }, [])

  function commit() {
    onContinue(title.trim() || fallback)
  }

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/40 p-4">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Fermer" onClick={onCancel} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 px-4 pb-3 pt-4">
          <PageTypeGlyph type={type} iconSize={18} className="h-9 w-9 rounded-xl" />
          <h2 id={titleId} className="min-w-0 flex-1 text-left text-base font-bold text-zinc-900">
            {PAGE_NAME_MODAL_TITLES[type]}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            className="shrink-0 rounded-lg p-1.5 text-zinc-400 hover:bg-gray-100 hover:text-zinc-700"
            aria-label="Fermer"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <div className="px-4 pb-4">
          <input
            ref={inputRef}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                commit()
              }
            }}
            className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-gray-400"
          />
        </div>

        <div className="flex justify-end border-t border-gray-100 bg-gray-50 px-4 py-3">
          <button
            type="button"
            onClick={commit}
            className="rounded-lg bg-zinc-800 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-900"
          >
            Continuer
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
