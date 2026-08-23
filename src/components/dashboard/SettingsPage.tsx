import { useEffect } from 'react'
import { DashboardLayout } from './DashboardLayout'
import { WorkspaceMembersSection } from './workspace/WorkspaceMembersSection'
import { WorkspaceSettingsSection } from './workspace/WorkspaceSettingsSection'

export function SettingsPage() {
  useEffect(() => {
    if (window.location.hash !== '#membres') return
    document.getElementById('membres')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  return (
    <DashboardLayout>
      <main className="flex-1 px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Paramètres</h1>
          <p className="mt-2 text-sm text-slate-500">
            Gérez votre espace de travail et ses membres.
          </p>

          <div className="mt-8 space-y-6">
            <WorkspaceSettingsSection />
            <WorkspaceMembersSection />
          </div>
        </div>
      </main>
    </DashboardLayout>
  )
}
