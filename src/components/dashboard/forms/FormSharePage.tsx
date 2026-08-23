import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { publicFormUrl } from '../../../api/publicFormApi'
import { FormEditorShell } from './FormEditorShell'
import { useFormDocument } from '../../../forms/useFormDocument'

export function FormSharePage() {
  const { form, publishForm, isFormReady, isLoading, error, retry, isInvalidId, isSaving } =
    useFormDocument()
  const [copied, setCopied] = useState(false)

  const shareUrl = useMemo(
    () => (form.id_form > 0 ? publicFormUrl(form.id_form) : ''),
    [form.id_form],
  )

  const copyLink = async () => {
    if (!shareUrl) return
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // ignore clipboard errors in unsupported environments
    }
  }

  const openPreview = () => {
    if (!shareUrl) return
    window.open(shareUrl, '_blank', 'noopener,noreferrer')
  }

  if (isInvalidId) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white p-6">
        <p className="text-sm text-slate-600">Identifiant de formulaire invalide.</p>
        <Link to="/dashboard" className="text-sm font-medium text-[#2563eb] hover:underline">
          Retour au dashboard
        </Link>
      </div>
    )
  }

  if (isLoading && !isFormReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <p className="text-sm font-medium text-slate-500">Chargement du formulaire…</p>
      </div>
    )
  }

  if (error && !isFormReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white p-6">
        <p className="max-w-md text-center text-sm text-red-700">{error}</p>
        <button
          type="button"
          onClick={retry}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700"
        >
          Réessayer
        </button>
      </div>
    )
  }

  return (
    <FormEditorShell activeTab="share">
      <div className="af-scroll-stable flex h-full min-h-0 items-center justify-center overflow-y-auto bg-white px-6 py-12">
        <div className="w-full max-w-xl text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-500 text-2xl text-white">
            ↗
          </div>

          <p className="mb-4 text-sm text-slate-500">
            Formulaire : <span className="font-semibold text-slate-800">{form.title}</span>
          </p>

          {form.published ? (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
                <input
                  readOnly
                  value={shareUrl}
                  className="min-w-0 flex-1 bg-transparent px-3 text-sm text-slate-700 outline-none"
                />
                <button
                  type="button"
                  onClick={() => void copyLink()}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700"
                >
                  {copied ? 'Copié !' : 'Copier'}
                </button>
                <button
                  type="button"
                  onClick={openPreview}
                  title="Ouvrir l’aperçu public"
                  aria-label="Ouvrir l’aperçu public"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700"
                >
                  ↗
                </button>
              </div>
              <button
                type="button"
                onClick={openPreview}
                className="mt-4 text-sm font-medium text-[#2563eb] hover:underline"
              >
                Ouvrir l’aperçu
              </button>
              <p className="mt-4 text-sm text-slate-500">
                Votre formulaire est publié. Les répondants peuvent y accéder via ce lien.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-semibold text-slate-900">
                Publiez votre formulaire pour le partager
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Une fois publié, le lien public sera actif sur {shareUrl || '…'}.
              </p>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void publishForm().catch(() => undefined)}
                className="mt-6 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {isSaving ? 'Publication…' : '⚡ Publier'}
              </button>
              <div className="mt-6 flex items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-2 opacity-70">
                <input
                  readOnly
                  value={shareUrl}
                  className="min-w-0 flex-1 bg-transparent px-3 text-sm text-slate-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => void copyLink()}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600"
                >
                  Copier
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </FormEditorShell>
  )
}
