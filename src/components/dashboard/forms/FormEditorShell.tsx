import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { publicFormUrl } from '../../../api/publicFormApi'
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
  const { form, publishForm, isSaving } = useFormEditor()
  const [showSettings, setShowSettings] = useState(false)

  const tabs: Array<{ id: FormEditorTab; label: string; to: string }> = [
    { id: 'edit', label: 'Éditer', to: `/dashboard/forms/${form.id_form}/edit` },
    { id: 'integrate', label: 'Intégrer', to: `/dashboard/forms/${form.id_form}/integrate` },
    { id: 'share', label: 'Partager', to: `/dashboard/forms/${form.id_form}/share` },
    { id: 'results', label: 'Résultats', to: `/dashboard/forms/${form.id_form}/results` },
  ]

  const isPublished = form.status === 'PUBLISHED'

  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
      <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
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
            onClick={() => navigate(`/dashboard/forms/${form.id_form}/edit?rename=1`)}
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
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            title="Paramètres"
          >
            ⚙
          </button>
          <button
            type="button"
            onClick={() => {
              if (form.id_form > 0) {
                window.open(publicFormUrl(form.id_form), '_blank', 'noopener,noreferrer')
              }
            }}
            className="hidden rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
          >
            Aperçu
          </button>
          <button
            type="button"
            disabled={isSaving || isPublished}
            onClick={() => void publishForm().catch(() => undefined)}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? '…' : isPublished ? '✓ Publié' : '⚡ Publier'}
          </button>
        </div>
      </header>

      <div className="flex gap-1 overflow-x-auto border-b border-slate-200 px-4 py-2 md:hidden">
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

      <div className="min-h-0 flex-1">{children}</div>

      {showSettings && <FormSettingsModal onClose={() => setShowSettings(false)} />}
    </div>
  )
}
