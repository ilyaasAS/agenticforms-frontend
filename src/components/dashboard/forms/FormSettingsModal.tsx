import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { formStatusLabel } from '../../../forms/types'
import { useFormEditor } from './FormEditorContext'

type FormSettingsModalProps = {
  onClose: () => void
}

export function FormSettingsModal({ onClose }: FormSettingsModalProps) {
  const navigate = useNavigate()
  const {
    form,
    updateDescription,
    archiveForm,
    unarchiveForm,
    unpublishForm,
    deleteCurrentForm,
    isSaving,
    error,
    clearError,
  } = useFormEditor()

  const cover = form.pages.find((page) => page.type === 'cover')
  const [description, setDescription] = useState(cover?.description ?? '')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  useEffect(() => {
    setDescription(cover?.description ?? '')
  }, [cover?.description])

  async function saveDescription() {
    setLocalError(null)
    clearError()
    const value =
      description.trim() === '' || description.trim() === 'Description (optionnel)'
        ? null
        : description.trim()
    try {
      await updateDescription(value)
    } catch {
      setLocalError('Impossible d’enregistrer la description.')
    }
  }

  async function handleArchiveToggle() {
    setLocalError(null)
    clearError()
    try {
      if (form.status === 'ARCHIVED') {
        await unarchiveForm()
      } else {
        await archiveForm()
      }
    } catch {
      setLocalError('Impossible de modifier le statut d’archivage.')
    }
  }

  async function handleUnpublish() {
    setLocalError(null)
    clearError()
    try {
      await unpublishForm()
    } catch {
      setLocalError('Impossible de repasser en brouillon.')
    }
  }

  async function handleDelete() {
    setLocalError(null)
    clearError()
    try {
      await deleteCurrentForm()
      onClose()
      navigate('/dashboard', { replace: true })
    } catch {
      setLocalError('Impossible de supprimer le formulaire.')
    }
  }

  const statusLabel = formStatusLabel(form.status)

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Paramètres du formulaire</h2>
            <p className="mt-0.5 text-xs text-slate-500">Statut : {statusLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 transition hover:text-slate-700"
            aria-label="Fermer"
          >
            ✕
          </button>
        </header>

        <div className="space-y-5 px-5 py-4">
          {(localError || error) && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {localError ?? error}
            </div>
          )}

          <label className="block text-sm font-medium text-slate-700">
            Description
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              onBlur={() => void saveDescription()}
              rows={3}
              placeholder="Description visible sur la couverture"
              className="mt-1.5 w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2563eb]"
            />
          </label>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-sm font-medium text-slate-800">Publication</p>
            <p className="mt-1 text-xs text-slate-500">
              {form.status === 'PUBLISHED'
                ? 'Le formulaire est publié et accessible via le lien de partage.'
                : form.status === 'ARCHIVED'
                  ? 'Le formulaire est archivé et masqué de la liste principale.'
                  : 'Brouillon — utilisez Publier dans la barre d’outils pour le mettre en ligne.'}
            </p>
            {form.status === 'PUBLISHED' && (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleUnpublish()}
                className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
              >
                Repasser en brouillon
              </button>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleArchiveToggle()}
              className="rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              {form.status === 'ARCHIVED' ? 'Désarchiver le formulaire' : 'Archiver le formulaire'}
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setConfirmDelete(true)}
                className="rounded-lg border border-rose-200 px-3 py-2 text-left text-sm font-medium text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
              >
                Supprimer définitivement…
              </button>
            ) : (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
                <p className="text-sm font-medium text-rose-900">
                  Supprimer « {form.title} » ?
                </p>
                <p className="mt-1 text-xs text-rose-700">
                  Cette action est irréversible. Tous les champs seront perdus.
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => void handleDelete()}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                  >
                    {isSaving ? 'Suppression…' : 'Confirmer la suppression'}
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-sm font-medium text-rose-800"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
