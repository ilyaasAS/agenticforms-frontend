import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, X } from 'lucide-react'
import { pageNavLabel, type FormPage } from '../../dashboard/forms/formData'
import { PageTypeGlyph } from './pageTypeIcons'

type MoveElementToPageModalProps = {
  pages: FormPage[]
  fromPageId: string
  onCancel: () => void
  onConfirm: (targetPageId: string) => void
}

export function MoveElementToPageModal({
  pages,
  fromPageId,
  onCancel,
  onConfirm,
}: MoveElementToPageModalProps) {
  const titleId = useId()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const candidates = pages.filter((page) => page.id !== fromPageId)
  const [selectedId, setSelectedId] = useState(candidates[0]?.id ?? '')

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  useEffect(() => {
    function onDoc(event: MouseEvent) {
      if (menuRef.current?.contains(event.target as Node)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const selectedPage = candidates.find((page) => page.id === selectedId) ?? candidates[0]

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/40 p-4">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Fermer" onClick={onCancel} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-[201] w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 px-4 pb-3 pt-4">
          <h2 id={titleId} className="min-w-0 flex-1 text-left text-base font-bold text-zinc-900">
            Passer à une autre page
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
          {candidates.length === 0 ? (
            <p className="text-sm text-slate-500">Aucune autre page disponible.</p>
          ) : (
            <div ref={menuRef}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
                className={`flex w-full items-center gap-3 rounded-xl border bg-white px-3 py-2.5 text-left transition ${
                  open ? 'border-blue-500 ring-2 ring-blue-100' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {selectedPage ? (
                  <>
                    <PageTypeGlyph type={selectedPage.type} iconSize={16} className="h-8 w-8 rounded-lg" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">
                      {pageNavLabel(selectedPage)}
                    </span>
                  </>
                ) : null}
                <ChevronDown
                  size={16}
                  className={`shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`}
                  aria-hidden
                />
              </button>
              {open ? (
                <div className="mt-1 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                  {candidates.map((page) => {
                    const active = page.id === selectedPage?.id
                    return (
                      <button
                        key={page.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(page.id)
                          setOpen(false)
                        }}
                        className={`flex w-full items-center gap-3 px-3 py-2.5 text-left ${
                          active ? 'bg-slate-50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <PageTypeGlyph type={page.type} iconSize={16} className="h-8 w-8 rounded-lg" />
                        <span className="truncate text-sm font-medium text-slate-900">
                          {pageNavLabel(page)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              ) : null}
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-100 px-4 py-3">
          <button
            type="button"
            disabled={!selectedPage}
            onClick={() => {
              if (selectedPage) onConfirm(selectedPage.id)
            }}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Se déplacer
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
