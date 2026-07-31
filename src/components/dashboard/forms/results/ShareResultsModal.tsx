import { useState } from 'react'
import { publicResultsShareUrl } from './resultsAnalytics'

type ShareResultsModalProps = {
  formId: number
  formTitle: string
  onClose: () => void
}

export function ShareResultsModal({ formId, formTitle, onClose }: ShareResultsModalProps) {
  const shareUrl = publicResultsShareUrl(formId)
  const [copied, setCopied] = useState(false)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // ignore
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Partager les résultats</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Accès pour les membres de votre espace — « {formTitle} »
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700"
            aria-label="Fermer"
          >
            ✕
          </button>
        </header>

        <div className="space-y-4 px-5 py-4">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
            <input
              readOnly
              value={shareUrl}
              className="min-w-0 flex-1 bg-transparent px-2 text-sm text-slate-700 outline-none"
            />
            <button
              type="button"
              onClick={() => void copyLink()}
              className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700"
            >
              {copied ? 'Copié !' : 'Copier'}
            </button>
          </div>
          <p className="text-xs leading-relaxed text-slate-500">
            Les destinataires doivent être connectés et avoir accès à l’espace de travail pour
            consulter le tableau de réponses.
          </p>
        </div>
      </div>
    </div>
  )
}
