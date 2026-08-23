import { useEffect, useState } from 'react'
import { useAuth } from '../../../auth/AuthContext'
import { toUserFacingErrorMessage } from '../../../api/client'
import { useWorkspace } from '../../../workspace/WorkspaceContext'
import { workspaceRoleLabel } from '../../../workspace/types'
import { ConfirmActionModal } from '../../ui/ConfirmActionModal'

function SectionCard({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

export function WorkspaceSettingsSection() {
  const { user } = useAuth()
  const {
    activeWorkspace,
    canUpdateWorkspace,
    canDeleteWorkspace,
    canTransferOwnership,
    updateWorkspace,
    deleteWorkspace,
    transferOwnership,
    members,
    isMembersLoading,
    error: contextError,
  } = useWorkspace()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [transferTargetId, setTransferTargetId] = useState<number | ''>('')
  const [isTransferring, setIsTransferring] = useState(false)
  const [pendingConfirm, setPendingConfirm] = useState<'delete' | 'transfer' | null>(null)

  useEffect(() => {
    if (activeWorkspace) {
      setName(activeWorkspace.name)
      setDescription(activeWorkspace.description ?? '')
      setSaveMessage(null)
      setLocalError(null)
    }
  }, [activeWorkspace?.id, activeWorkspace?.name, activeWorkspace?.description])

  if (!activeWorkspace) {
    return (
      <SectionCard title="Espace de travail">
        <p className="text-sm text-slate-500">Aucun espace de travail sélectionné.</p>
      </SectionCard>
    )
  }

  const transferCandidates = members.filter(
    (m) => m.userId !== user?.id && m.role !== 'OWNER',
  )

  async function handleSaveWorkspace() {
    setLocalError(null)
    setSaveMessage(null)
    setIsSaving(true)
    try {
      await updateWorkspace({
        name: name.trim(),
        description: description.trim() || undefined,
      })
      setSaveMessage('Espace mis à jour.')
    } catch (err) {
      setLocalError(toUserFacingErrorMessage(err))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDeleteWorkspace() {
    setPendingConfirm('delete')
  }

  async function confirmDeleteWorkspace() {
    setLocalError(null)
    setIsDeleting(true)
    try {
      await deleteWorkspace()
      setPendingConfirm(null)
    } catch (err) {
      setLocalError(toUserFacingErrorMessage(err))
    } finally {
      setIsDeleting(false)
    }
  }

  async function handleTransferOwnership() {
    if (transferTargetId === '') {
      setLocalError('Sélectionnez un membre pour le transfert.')
      return
    }
    setPendingConfirm('transfer')
  }

  async function confirmTransferOwnership() {
    if (transferTargetId === '') return
    setLocalError(null)
    setIsTransferring(true)
    try {
      await transferOwnership(transferTargetId)
      setTransferTargetId('')
      setSaveMessage('Propriété transférée.')
      setPendingConfirm(null)
    } catch (err) {
      setLocalError(toUserFacingErrorMessage(err))
    } finally {
      setIsTransferring(false)
    }
  }

  const displayError = localError ?? contextError

  return (
    <SectionCard
      title="Espace de travail"
      description={`Slug : ${activeWorkspace.slug} · Votre rôle : ${workspaceRoleLabel(activeWorkspace.myRole)}`}
    >
      {displayError && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {displayError}
        </p>
      )}
      {saveMessage && (
        <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800" role="status">
          {saveMessage}
        </p>
      )}

      <div className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Nom</span>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={!canUpdateWorkspace}
            maxLength={255}
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20 disabled:bg-slate-50 disabled:text-slate-500"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Description</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            disabled={!canUpdateWorkspace}
            rows={3}
            maxLength={5000}
            className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20 disabled:bg-slate-50 disabled:text-slate-500"
          />
        </label>

        {canUpdateWorkspace && (
          <button
            type="button"
            onClick={handleSaveWorkspace}
            disabled={isSaving || !name.trim()}
            className="rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {isSaving ? 'Enregistrement…' : 'Enregistrer l’espace'}
          </button>
        )}
      </div>

      {canTransferOwnership && transferCandidates.length > 0 && (
        <div className="mt-8 border-t border-slate-100 pt-6">
          <h3 className="text-sm font-semibold text-slate-900">Transférer la propriété</h3>
          <p className="mt-1 text-xs text-slate-500">
            Désignez un autre membre comme propriétaire de cet espace.
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <label className="min-w-[200px] flex-1">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Nouveau propriétaire</span>
              <select
                value={transferTargetId}
                onChange={(event) =>
                  setTransferTargetId(event.target.value ? Number(event.target.value) : '')
                }
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
              >
                <option value="">Sélectionner un membre</option>
                {transferCandidates.map((member) => (
                  <option key={member.userId} value={member.userId}>
                    {member.fullName || member.email} ({workspaceRoleLabel(member.role)})
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={handleTransferOwnership}
              disabled={isTransferring || transferTargetId === ''}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              {isTransferring ? 'Transfert…' : 'Transférer'}
            </button>
          </div>
        </div>
      )}

      {canDeleteWorkspace && (
        <div className="mt-8 border-t border-slate-100 pt-6">
          <h3 className="text-sm font-semibold text-red-700">Zone sensible</h3>
          <p className="mt-1 text-xs text-slate-500">
            La suppression efface l’espace et tous ses membres.
          </p>
          <button
            type="button"
            onClick={handleDeleteWorkspace}
            disabled={isDeleting}
            className="mt-3 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-60"
          >
            {isDeleting ? 'Suppression…' : 'Supprimer l’espace'}
          </button>
        </div>
      )}

      {isMembersLoading && (
        <p className="mt-4 text-xs text-slate-400">Mise à jour des membres…</p>
      )}

      {pendingConfirm === 'delete' ? (
        <ConfirmActionModal
          title={`Supprimer « ${activeWorkspace.name} »`}
          message="Cet espace de travail et tous ses formulaires seront définitivement supprimés. Cette action est irréversible."
          busy={isDeleting}
          busyLabel="Suppression…"
          error={localError}
          onCancel={() => {
            setPendingConfirm(null)
            setLocalError(null)
          }}
          onConfirm={() => void confirmDeleteWorkspace()}
        />
      ) : null}

      {pendingConfirm === 'transfer' ? (
        <ConfirmActionModal
          title="Transférer la propriété"
          message="Vous deviendrez administrateur de cet espace. Le nouveau propriétaire aura tous les droits."
          confirmLabel="Oui"
          confirmTone="primary"
          busy={isTransferring}
          busyLabel="Transfert…"
          error={localError}
          onCancel={() => {
            setPendingConfirm(null)
            setLocalError(null)
          }}
          onConfirm={() => void confirmTransferOwnership()}
        />
      ) : null}
    </SectionCard>
  )
}
