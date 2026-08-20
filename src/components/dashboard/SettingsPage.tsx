import { useEffect, useState } from 'react'
import { DashboardLayout } from './DashboardLayout'
import { WorkspaceMembersSection } from './workspace/WorkspaceMembersSection'
import { WorkspaceSettingsSection } from './workspace/WorkspaceSettingsSection'
import {
  defaultNotificationSettings,
  type NotificationSettings,
} from './accountData'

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

function ToggleSetting({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-100 px-4 py-4 transition hover:bg-slate-50">
      <span>
        <span className="block text-sm font-medium text-slate-900">{label}</span>
        <span className="mt-0.5 block text-xs text-slate-500">{description}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-5 w-5 rounded border-slate-300 text-[#2563eb] focus:ring-[#2563eb]"
      />
    </label>
  )
}

export function SettingsPage() {
  const [language, setLanguage] = useState('fr')
  const [aiSuggestions, setAiSuggestions] = useState(true)
  const [notifications, setNotifications] = useState<NotificationSettings>(
    defaultNotificationSettings,
  )

  useEffect(() => {
    if (window.location.hash !== '#membres') return
    document.getElementById('membres')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  const updateNotification = (key: keyof NotificationSettings, value: boolean) => {
    setNotifications((current) => ({ ...current, [key]: value }))
  }

  return (
    <DashboardLayout>
      <main className="flex-1 px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Paramètres</h1>
          <p className="mt-2 text-sm text-slate-500">
            Personnalisez votre expérience AgenticForms.
          </p>

          <div className="mt-8 space-y-6">
            <WorkspaceSettingsSection />
            <WorkspaceMembersSection />

            <SectionCard
              title="Notifications"
              description="Choisissez les alertes que vous souhaitez recevoir par email."
            >
              <div className="space-y-3">
                <ToggleSetting
                  label="Nouvelles réponses"
                  description="Recevoir un email à chaque nouvelle soumission de formulaire."
                  checked={notifications.newResponses}
                  onChange={(value) => updateNotification('newResponses', value)}
                />
                <ToggleSetting
                  label="Résumé hebdomadaire"
                  description="Un récapitulatif de vos formulaires chaque lundi."
                  checked={notifications.weeklySummary}
                  onChange={(value) => updateNotification('weeklySummary', value)}
                />
                <ToggleSetting
                  label="Nouveautés produit"
                  description="Informations sur les nouvelles fonctionnalités AgenticForms."
                  checked={notifications.productUpdates}
                  onChange={(value) => updateNotification('productUpdates', value)}
                />
              </div>
            </SectionCard>

            <SectionCard title="Langue" description="Langue de l'interface et des emails.">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Langue</span>
                <select
                  value={language}
                  onChange={(event) => setLanguage(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
                >
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                </select>
              </label>
            </SectionCard>

            <SectionCard
              title="Intelligence artificielle"
              description="Options liées à la génération et aux suggestions IA."
            >
              <ToggleSetting
                label="Suggestions IA"
                description="Afficher des suggestions automatiques lors de la création de formulaires."
                checked={aiSuggestions}
                onChange={setAiSuggestions}
              />
            </SectionCard>

            <SectionCard title="Enregistrement">
              <button
                type="button"
                className="rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Enregistrer les paramètres
              </button>
            </SectionCard>
          </div>
        </div>
      </main>
    </DashboardLayout>
  )
}
