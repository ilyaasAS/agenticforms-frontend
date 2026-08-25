import { AlertTriangle } from 'lucide-react'
import { createPortal } from 'react-dom'

export type ConfirmActionModalProps = {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  busy?: boolean
  busyLabel?: string
  error?: string | null
  /** Bouton de confirmation rouge (suppression) ou bleu (action sensible non destructive). */
  confirmTone?: 'danger' | 'primary'
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmActionModal({
  title,
  message,
  confirmLabel = 'Oui',
  cancelLabel = 'Non',
  busy = false,
  busyLabel,
  error = null,
  confirmTone = 'danger',
  onConfirm,
  onCancel,
}: ConfirmActionModalProps) {
  const confirmClass =
    confirmTone === 'primary'
      ? 'bg-[#2563eb] hover:bg-blue-700'
      : 'bg-rose-600 hover:bg-rose-700'

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
      onClick={onCancel}
      role="presentation"
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white px-6 py-6 text-center shadow-xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-action-title"
        aria-describedby="confirm-action-message"
      >
        <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <AlertTriangle size={20} strokeWidth={2} aria-hidden />
        </div>
        <h2 id="confirm-action-title" className="text-base font-semibold text-slate-900">
          {title}
        </h2>
        <p id="confirm-action-message" className="mt-2 text-sm leading-relaxed text-slate-600">
          {message}
        </p>
        {error ? (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-left text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="min-w-[5.5rem] rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`min-w-[5.5rem] rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-60 ${confirmClass}`}
          >
            {busy ? (busyLabel ?? confirmLabel) : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
