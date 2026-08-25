import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

type ModalShellProps = {
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
  maxWidth?: 'md' | 'lg' | 'xl'
}

export function ModalShell({
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'lg',
}: ModalShellProps) {
  const widthClass =
    maxWidth === 'xl' ? 'max-w-3xl' : maxWidth === 'md' ? 'max-w-md' : 'max-w-2xl'

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className={`w-full ${widthClass} rounded-2xl border border-slate-200 bg-white shadow-xl`}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <h2 id="modal-title" className="text-xl font-semibold text-slate-900">
              {title}
            </h2>
            {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
