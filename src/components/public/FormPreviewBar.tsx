import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Monitor, RotateCcw, Smartphone, X } from 'lucide-react'
import { PageTypeGlyph } from '../builder/pages/pageTypeIcons'

export type PreviewPageOption = {
  id: string
  type: string
  title: string
  navLabel?: string | null
}

export type PreviewViewport = 'desktop' | 'mobile'

type FormPreviewBarProps = {
  formTitle: string
  pages: PreviewPageOption[]
  currentPageId: string | null
  onSelectPage: (pageId: string) => void
  showRestart: boolean
  onRestart: () => void
  onExit: () => void
  viewport: PreviewViewport
  onViewportChange: (viewport: PreviewViewport) => void
}

function previewPageLabel(page: PreviewPageOption): string {
  if (page.navLabel?.trim()) return page.navLabel.trim()
  if (page.type === 'cover') return 'Couverture'
  if (page.type === 'login') return 'Se connecter'
  if (page.type === 'ending') return 'Merci'
  return page.title?.trim() || 'Page'
}

export function FormPreviewBar({
  formTitle,
  pages,
  currentPageId,
  onSelectPage,
  showRestart,
  onRestart,
  onExit,
  viewport,
  onViewportChange,
}: FormPreviewBarProps) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const current = pages.find((page) => page.id === currentPageId) ?? null

  useEffect(() => {
    if (!open) return
    function onDoc(event: MouseEvent) {
      if (menuRef.current?.contains(event.target as Node)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  return (
    <header className="sticky top-0 z-[80] flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 sm:px-4">
      <p className="min-w-0 truncate text-sm font-semibold text-slate-800">{formTitle}</p>

      <div className="hidden rounded-lg bg-slate-100 p-0.5 sm:flex">
        <button
          type="button"
          onClick={() => onViewportChange('desktop')}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
            viewport === 'desktop' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Monitor size={14} strokeWidth={2} aria-hidden />
          Ordinateur
        </button>
        <button
          type="button"
          onClick={() => onViewportChange('mobile')}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
            viewport === 'mobile' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Smartphone size={14} strokeWidth={2} aria-hidden />
          Mobile
        </button>
      </div>

      <div className="flex items-center gap-2">
        {showRestart ? null : (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              className="inline-flex max-w-[200px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
              aria-haspopup="listbox"
              aria-expanded={open}
            >
              <PageTypeGlyph type={current?.type ?? 'form'} iconSize={14} className="h-6 w-6" />
              <span className="truncate">{current ? previewPageLabel(current) : 'Page'}</span>
              <ChevronDown size={14} className="shrink-0 text-slate-400" aria-hidden />
            </button>
            {open ? (
              <ul
                role="listbox"
                className="absolute right-0 z-[90] mt-1 min-w-[220px] overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
              >
                {pages.map((page) => {
                  const selected = page.id === currentPageId
                  return (
                    <li key={page.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          onSelectPage(page.id)
                          setOpen(false)
                        }}
                        className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm ${
                          selected
                            ? 'bg-blue-50 font-semibold text-[#2563eb]'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <PageTypeGlyph type={page.type} iconSize={16} className="h-7 w-7" />
                        {previewPageLabel(page)}
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : null}
          </div>
        )}

        {showRestart ? (
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            <RotateCcw size={14} strokeWidth={2.2} aria-hidden />
            Recommencer
          </button>
        ) : null}

        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <X size={14} strokeWidth={2.4} aria-hidden />
          Quitter l’aperçu
        </button>
      </div>
    </header>
  )
}
