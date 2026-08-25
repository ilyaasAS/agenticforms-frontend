import { useState } from 'react'
import { createPortal } from 'react-dom'
import { toUserFacingErrorMessage } from '../../../api/client'
import { useWorkspace } from '../../../workspace/WorkspaceContext'

type CreateWorkspaceModalProps = {
  onClose: () => void
}

export function CreateWorkspaceModal({ onClose }: CreateWorkspaceModalProps) {
  const { createWorkspace } = useWorkspace()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Le nom de l’espace est requis.')
      return
    }

    setIsSubmitting(true)
    setError(null)
    try {
      await createWorkspace({
        name: trimmedName,
        description: description.trim() || undefined,
      })
      onClose()
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-workspace-title"
      >
        <div className="border-b border-slate-100 px-6 py-5">
          <h2 id="create-workspace-title" className="text-xl font-semibold text-slate-900">
            Nouvel espace de travail
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Créez un espace pour organiser vos formulaires et inviter des collaborateurs.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Nom</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={255}
              required
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
              placeholder="Mon équipe marketing"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">
              Description <span className="text-slate-400">(optionnel)</span>
            </span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              maxLength={5000}
              className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
              placeholder="Décrivez brièvement cet espace…"
            />
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {isSubmitting ? 'Création…' : 'Créer l’espace'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
