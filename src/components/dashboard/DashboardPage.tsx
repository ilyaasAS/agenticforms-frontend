import { useCallback, useEffect, useMemo, useState } from 'react'
import { toUserFacingErrorMessage } from '../../api/client'
import { deleteForm, duplicateForm, listForms, updateForm } from '../../api/formApi'
import { useAuth } from '../../auth/AuthContext'
import { displayNameFromUser } from '../../auth/userDisplay'
import { useWorkspace } from '../../workspace/WorkspaceContext'
import { workspaceRoleLabel } from '../../workspace/types'
import { useCreateFlow } from './create/CreateFlowContext'
import { toDashboardForm, type DashboardForm } from './dashboardData'
import {
  ConfirmDeleteFormModal,
  FormListItem,
  FormRecentCard,
  RenameFormModal,
} from './DashboardFormItems'
import { DashboardHero } from './DashboardHero'

const RECENT_FORMS_LIMIT = 3

type ListFilter = 'active' | 'archived'

export function DashboardPage() {
  return <DashboardContent />
}

function DashboardContent() {
  const { user } = useAuth()
  const {
    activeWorkspaceId,
    activeWorkspace,
    isLoading: isWorkspaceLoading,
    canUpdateWorkspace,
  } = useWorkspace()
  const { openFormModal } = useCreateFlow()
  const { greetingName } = displayNameFromUser(user)

  const [forms, setForms] = useState<DashboardForm[]>([])
  const [isFormsLoading, setIsFormsLoading] = useState(false)
  const [formsError, setFormsError] = useState<string | null>(null)
  const [listFilter, setListFilter] = useState<ListFilter>('active')
  const [actionBusyId, setActionBusyId] = useState<number | null>(null)
  const [pendingDelete, setPendingDelete] = useState<DashboardForm | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [pendingRename, setPendingRename] = useState<DashboardForm | null>(null)
  const [renameError, setRenameError] = useState<string | null>(null)

  const loadForms = useCallback(async (workspaceId: number) => {
    setIsFormsLoading(true)
    setFormsError(null)
    try {
      const summaries = await listForms(workspaceId)
      setForms(summaries.map(toDashboardForm))
    } catch (err) {
      setForms([])
      setFormsError(toUserFacingErrorMessage(err))
    } finally {
      setIsFormsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (activeWorkspaceId == null) {
      setForms([])
      setFormsError(null)
      setIsFormsLoading(false)
      return
    }
    void loadForms(activeWorkspaceId)
  }, [activeWorkspaceId, loadForms])

  useEffect(() => {
    if (activeWorkspaceId == null) return

    function refresh() {
      if (document.visibilityState === 'visible' && activeWorkspaceId != null) {
        void loadForms(activeWorkspaceId)
      }
    }

    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [activeWorkspaceId, loadForms])

  const activeForms = useMemo(
    () => forms.filter((form) => form.statusCode !== 'ARCHIVED'),
    [forms],
  )
  const archivedForms = useMemo(
    () => forms.filter((form) => form.statusCode === 'ARCHIVED'),
    [forms],
  )
  const displayedForms = listFilter === 'active' ? activeForms : archivedForms
  const recentForms = activeForms.slice(0, RECENT_FORMS_LIMIT)

  const showEmpty =
    !isFormsLoading &&
    !formsError &&
    displayedForms.length === 0 &&
    activeWorkspaceId != null
  const showList = !isFormsLoading && !formsError && displayedForms.length > 0

  async function handleArchive(form: DashboardForm) {
    if (activeWorkspaceId == null) return
    setActionBusyId(form.id)
    try {
      await updateForm(activeWorkspaceId, form.id, { status: 'ARCHIVED' })
      await loadForms(activeWorkspaceId)
    } catch (err) {
      setFormsError(toUserFacingErrorMessage(err))
    } finally {
      setActionBusyId(null)
    }
  }

  async function handleRestore(form: DashboardForm) {
    if (activeWorkspaceId == null) return
    setActionBusyId(form.id)
    try {
      await updateForm(activeWorkspaceId, form.id, { status: 'DRAFT' })
      await loadForms(activeWorkspaceId)
    } catch (err) {
      setFormsError(toUserFacingErrorMessage(err))
    } finally {
      setActionBusyId(null)
    }
  }

  async function handleConfirmDelete() {
    if (activeWorkspaceId == null || pendingDelete == null) return
    setActionBusyId(pendingDelete.id)
    setDeleteError(null)
    try {
      await deleteForm(activeWorkspaceId, pendingDelete.id)
      setPendingDelete(null)
      await loadForms(activeWorkspaceId)
    } catch (err) {
      setDeleteError(toUserFacingErrorMessage(err))
    } finally {
      setActionBusyId(null)
    }
  }

  async function handleConfirmRename(title: string) {
    if (activeWorkspaceId == null || pendingRename == null) return
    setActionBusyId(pendingRename.id)
    setRenameError(null)
    try {
      await updateForm(activeWorkspaceId, pendingRename.id, { title })
      setPendingRename(null)
      await loadForms(activeWorkspaceId)
    } catch (err) {
      setRenameError(toUserFacingErrorMessage(err))
    } finally {
      setActionBusyId(null)
    }
  }

  async function handleDuplicate(form: DashboardForm) {
    if (activeWorkspaceId == null) return
    setActionBusyId(form.id)
    try {
      await duplicateForm(activeWorkspaceId, form.id)
      await loadForms(activeWorkspaceId)
    } catch (err) {
      setFormsError(toUserFacingErrorMessage(err))
    } finally {
      setActionBusyId(null)
    }
  }

  const formActions = {
    onArchive: (item: DashboardForm) => void handleArchive(item),
    onRestore: (item: DashboardForm) => void handleRestore(item),
    onDuplicate: (item: DashboardForm) => void handleDuplicate(item),
    onRename: (item: DashboardForm) => {
      setRenameError(null)
      setPendingRename(item)
    },
    onDelete: (item: DashboardForm) => {
      setDeleteError(null)
      setPendingDelete(item)
    },
  }

  return (
    <>
      <DashboardHero />

      <main className="flex-1 px-5 py-8 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-xl font-semibold text-slate-900 sm:text-2xl">
            Bienvenue{greetingName ? `, ${greetingName}` : ''}
          </h2>
          {activeWorkspace && !isWorkspaceLoading && (
            <p className="text-sm text-slate-500">
              Espace actif :{' '}
              <span className="font-medium text-slate-700">{activeWorkspace.name}</span>
              <span className="text-slate-400"> · {workspaceRoleLabel(activeWorkspace.myRole)}</span>
            </p>
          )}
        </div>

        {activeWorkspaceId == null && !isWorkspaceLoading && (
          <div className="mt-8 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Aucun espace de travail actif. Créez ou sélectionnez un espace pour voir vos
            formulaires.
          </div>
        )}

        {formsError && (
          <div className="mt-8 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-red-700">{formsError}</p>
            {activeWorkspaceId != null && (
              <button
                type="button"
                onClick={() => void loadForms(activeWorkspaceId)}
                className="shrink-0 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700 transition hover:bg-red-100"
              >
                Réessayer
              </button>
            )}
          </div>
        )}

        {isFormsLoading && (
          <div className="mt-8 space-y-6" aria-busy="true" aria-live="polite">
            <section>
              <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
              <div className="mt-4 flex gap-4 overflow-hidden">
                {[0, 1, 2].map((key) => (
                  <div
                    key={key}
                    className="h-40 min-w-[160px] flex-1 animate-pulse rounded-xl border border-slate-200 bg-slate-100 sm:min-w-[180px]"
                  />
                ))}
              </div>
            </section>
            <section className="space-y-3">
              {[0, 1, 2].map((key) => (
                <div
                  key={key}
                  className="h-20 animate-pulse rounded-xl border border-slate-200 bg-slate-100"
                />
              ))}
            </section>
          </div>
        )}

        {!isFormsLoading && !formsError && activeWorkspaceId != null && (
          <div className="mt-8 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setListFilter('active')}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                listFilter === 'active'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Actifs ({activeForms.length})
            </button>
            <button
              type="button"
              onClick={() => setListFilter('archived')}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                listFilter === 'archived'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Archivés ({archivedForms.length})
            </button>
          </div>
        )}

        {showEmpty && (
          <section className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h3 className="text-base font-semibold text-slate-900">
              {listFilter === 'archived' ? 'Aucun formulaire archivé' : 'Aucun formulaire'}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              {listFilter === 'archived'
                ? 'Les formulaires archivés apparaîtront ici.'
                : canUpdateWorkspace
                  ? 'Cet espace ne contient pas encore de formulaire. Créez-en un pour commencer à collecter des réponses.'
                  : 'Cet espace ne contient pas encore de formulaire. Demandez à un administrateur d’en créer un.'}
            </p>
            {listFilter === 'active' && canUpdateWorkspace && (
              <button
                type="button"
                onClick={openFormModal}
                className="mt-5 rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                Créer un formulaire
              </button>
            )}
          </section>
        )}

        {showList && (
          <>
            {listFilter === 'active' && recentForms.length > 0 && (
              <section className="mt-6">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-semibold text-slate-900 sm:text-lg">
                    Récemment modifiés
                  </h3>
                  <span className="text-xs text-slate-400">
                    {activeForms.length} formulaire{activeForms.length > 1 ? 's' : ''}
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-4">
                  {recentForms.map((form) => (
                    <FormRecentCard
                      key={form.id}
                      form={form}
                      busy={actionBusyId === form.id}
                      {...formActions}
                    />
                  ))}
                </div>
              </section>
            )}

            <section className="mt-8 space-y-3">
              <h3 className="text-base font-semibold text-slate-900 sm:text-lg">
                {listFilter === 'archived' ? 'Formulaires archivés' : 'Tous les formulaires'}
              </h3>
              {displayedForms.map((form) => (
                <FormListItem
                  key={form.id}
                  form={form}
                  busy={actionBusyId === form.id}
                  {...formActions}
                />
              ))}
            </section>
          </>
        )}
      </main>

      {pendingRename && (
        <RenameFormModal
          form={pendingRename}
          busy={actionBusyId === pendingRename.id}
          error={renameError}
          onCancel={() => {
            setPendingRename(null)
            setRenameError(null)
          }}
          onSave={(title) => void handleConfirmRename(title)}
        />
      )}
      {pendingDelete && (
        <ConfirmDeleteFormModal
          form={pendingDelete}
          busy={actionBusyId === pendingDelete.id}
          error={deleteError}
          onCancel={() => {
            setPendingDelete(null)
            setDeleteError(null)
          }}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}
    </>
  )
}
