import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useFormEditor } from './FormEditorContext'
import { FormSettingsModal } from './FormSettingsModal'

type FormEditorTab = 'edit' | 'integrate' | 'share' | 'results'

type FormEditorShellProps = {
  activeTab: FormEditorTab
  children: ReactNode
  rightActions?: ReactNode
}

export function FormEditorShell({ activeTab, children, rightActions }: FormEditorShellProps) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const workspaceQuery = searchParams.get('workspaceId')
  const { form, publishForm, error, clearError } = useFormEditor()
  const [showSettings, setShowSettings] = useState(false)
  const [publishError, setPublishError] = useState<string | null>(null)
  const [isPublishing, setIsPublishing] = useState(false)

  function withWorkspace(path: string): string {
    if (!workspaceQuery) {
      return path
    }
    const url = new URL(path, 'https://local.invalid')
    url.searchParams.set('workspaceId', workspaceQuery)
    return `${url.pathname}${url.search}`
  }

  const tabs: Array<{ id: FormEditorTab; label: string; to: string }> = [
    { id: 'edit', label: 'Éditer', to: withWorkspace(`/dashboard/forms/${form.id_form}/edit`) },
    { id: 'integrate', label: 'Intégrer', to: withWorkspace(`/dashboard/forms/${form.id_form}/integrate`) },
    { id: 'share', label: 'Partager', to: withWorkspace(`/dashboard/forms/${form.id_form}/share`) },
    { id: 'results', label: 'Résultats', to: withWorkspace(`/dashboard/forms/${form.id_form}/results`) },
  ]

  const isPublished = form.status === 'PUBLISHED'
  const canPublish = !isPublished || form.hasUnpublishedChanges
  const bannerError = publishError ?? error

  return (
    <div className="flex h-dvh max-h-dvh flex-col overflow-hidden overscroll-none bg-white font-sans text-slate-900">
      <header className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100"
            aria-label="Retour au dashboard"
          >
            ⌂
          </Link>
          <button
            type="button"
            onClick={() => navigate(withWorkspace(`/dashboard/forms/${form.id_form}/edit?rename=1`))}
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold transition hover:bg-slate-100"
          >
            {form.title}
            <span className="text-slate-400">▾</span>
          </button>
        </div>

        <nav className="hidden items-center gap-1 rounded-full bg-slate-100 p-1 md:flex">
          {tabs.map((tab) => (
            <Link
              key={tab.id}
              to={tab.to}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {rightActions}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              title="Paramètres"
            >
              ⚙
            </button>
            <button
              type="button"
              onClick={() => {
                if (form.id_form > 0) {
                  navigate(`/t/${form.id_form}?preview=1`)
                }
              }}
              className="hidden h-9 shrink-0 items-center rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
            >
              Aperçu
            </button>
            <button
              type="button"
              disabled={isPublishing || !canPublish}
              onClick={() => {
                setPublishError(null)
                setIsPublishing(true)
                void publishForm()
                  .catch((err: unknown) => {
                    setPublishError(
                      err instanceof Error ? err.message : 'La publication a échoué. Réessayez.',
                    )
                  })
                  .finally(() => setIsPublishing(false))
              }}
              className="inline-flex h-9 w-[7.25rem] shrink-0 items-center justify-center rounded-lg bg-slate-900 px-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              title={
                !canPublish
                  ? 'Aucune modification depuis la dernière publication'
                  : isPublished
                    ? 'Des modifications brouillon ne sont pas encore en ligne'
                    : 'Publier la version actuelle'
              }
            >
              <span className="inline-flex items-center gap-1.5 leading-none">
                {!canPublish ? (
                  <>
                    <span aria-hidden="true">✓</span>
                    Publié
                  </>
                ) : isPublishing ? (
                  <span aria-hidden="true">…</span>
                ) : (
                  <>
                    <span aria-hidden="true">⚡</span>
                    Publier
                  </>
                )}
              </span>
            </button>
          </div>
        </div>
      </header>

      {bannerError ? (
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          <span>{bannerError}</span>
          <button
            type="button"
            className="font-medium underline"
            onClick={() => {
              setPublishError(null)
              clearError()
            }}
          >
            Fermer
          </button>
        </div>
      ) : null}

      <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-slate-200 px-4 py-2 md:hidden">
        {tabs.map((tab) => (
          <Link
            key={tab.id}
            to={tab.to}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ${
              activeTab === tab.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {/* Zone unique scrollable : évite l’apparition/disparition de la scrollbar document */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>

      {showSettings && <FormSettingsModal onClose={() => setShowSettings(false)} />}
    </div>
  )
}
