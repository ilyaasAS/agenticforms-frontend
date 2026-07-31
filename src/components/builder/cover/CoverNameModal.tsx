import { useEffect, useId, useRef, useState } from 'react'
import { BookOpen, X } from 'lucide-react'
import { DEFAULT_COVER_PAGE_TITLE } from './coverTypes'

type CoverNameModalProps = {
  initialTitle?: string
  onCancel: () => void
  onContinue: (title: string) => void
}

export function CoverNameModal({
  initialTitle = DEFAULT_COVER_PAGE_TITLE,
  onCancel,
  onContinue,
}: CoverNameModalProps) {
  const titleId = useId()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [title, setTitle] = useState(initialTitle)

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
    const trimmed = title.trim() || DEFAULT_COVER_PAGE_TITLE
    onContinue(trimmed)
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/40 p-4">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Fermer" onClick={onCancel} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 px-4 pb-3 pt-4">
          <span className="flex shrink-0 rounded-xl bg-sky-100 p-2 text-sky-500">
            <BookOpen size={18} strokeWidth={2} />
          </span>
          <h2 id={titleId} className="min-w-0 flex-1 text-left text-base font-bold text-zinc-900">
            Nommez votre page de couverture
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
    </div>
  )
}
