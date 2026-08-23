import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { FormEditorShell } from './FormEditorShell'
import { useFormDocument } from '../../../forms/useFormDocument'
import {
  integrationApps,
  integrationCategories,
  workflowCategories,
  workflowTemplates,
  type IntegrationCategory,
  type IntegrationSection,
} from './formData'
import { IntegrationBrandIcon, WorkflowStepIcon } from './integrationIcons'
import {
  connectIntegrations,
  type ConnectIntegrationId,
} from '../create/ConnectIntegrationsModal'
import { ConnectProviderFlow } from '../create/ConnectProviderFlow'

function BoltIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" />
    </svg>
  )
}

function WorkflowNavIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="6" cy="7" r="2.2" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="18" cy="7" r="2.2" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="12" cy="17" r="2.2" stroke="currentColor" strokeWidth="1.7" />
      <path stroke="currentColor" strokeWidth="1.7" d="M8 7h8M7.5 8.8 10.8 15M16.5 8.8 13.2 15" />
    </svg>
  )
}

function SearchIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" d="m16 16 3.5 3.5" />
    </svg>
  )
}

function LockIcon({ className = 'h-3 w-3' }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  )
}

function ComingSoonBadge({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-slate-200/90 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 ${className}`}
    >
      <LockIcon />
      Bientôt
    </span>
  )
}

function IntegrationCard({
  name,
  icon,
  badge,
  available = false,
}: {
  name: string
  icon: string
  badge?: 'Enterprise' | 'Paid'
  available?: boolean
}) {
  const comingSoon = !available

  return (
    <button
      type="button"
      disabled={comingSoon}
      title={comingSoon ? 'Bientôt disponible' : undefined}
      aria-label={comingSoon ? `${name} — bientôt disponible` : name}
      className={`relative flex flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-6 text-center transition ${
        comingSoon
          ? 'cursor-not-allowed opacity-80'
          : 'hover:border-slate-300 hover:bg-slate-50'
      }`}
    >
      {comingSoon ? (
        <span className="absolute left-2 top-2">
          <ComingSoonBadge />
        </span>
      ) : badge ? (
        <span className="absolute left-2 top-2 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
          {badge}
        </span>
      ) : null}
      <IntegrationBrandIcon id={icon} className="h-9 w-9" />
      <span className="text-xs font-semibold text-slate-800">{name}</span>
    </button>
  )
}

function IntegrationSectionBlock({
  title,
  subtitle,
  badges,
  apps,
}: {
  title: string
  subtitle?: string
  badges?: ReactNode
  apps: typeof integrationApps
}) {
  if (apps.length === 0) return null

  return (
    <section className="mb-10">
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {badges}
      </div>
      {subtitle ? <p className="mb-4 text-sm text-slate-500">{subtitle}</p> : <div className="mb-4" />}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {apps.map((app) => (
          <IntegrationCard
            key={app.id}
            name={app.name}
            icon={app.icon}
            badge={app.badge}
            available={app.available === true}
          />
        ))}
      </div>
    </section>
  )
}

export function FormIntegratePage() {
  const navigate = useNavigate()
  const { formId } = useParams()
  const { form, isFormReady, isLoading, error, retry, isInvalidId } = useFormDocument()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState<'integrations' | 'workflows'>('integrations')
  const [search, setSearch] = useState('')
  const [connectAppId, setConnectAppId] = useState<ConnectIntegrationId | null>(null)

  useEffect(() => {
    const id = searchParams.get('connect')
    if (id && connectIntegrations.some((item) => item.id === id)) {
      setConnectAppId(id as ConnectIntegrationId)
    }
  }, [searchParams])

  function dismissConnect() {
    setConnectAppId(null)
    if (searchParams.has('connect')) {
      const next = new URLSearchParams(searchParams)
      next.delete('connect')
      setSearchParams(next, { replace: true })
    }
  }
  const [category, setCategory] = useState<'all' | IntegrationCategory>('all')
  const [workflowFilter, setWorkflowFilter] = useState<(typeof workflowCategories)[number]>(
    'Tous les flux de travail',
  )

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase()
    return integrationApps.filter((app) => {
      const matchesSearch = !q || app.name.toLowerCase().includes(q)
      const matchesCategory = category === 'all' || app.categories.includes(category)
      return matchesSearch && matchesCategory
    })
  }, [search, category])

  const filteredWorkflows = useMemo(() => {
    if (workflowFilter === 'Tous les flux de travail') return workflowTemplates
    return workflowTemplates.filter((group) => group.category === workflowFilter)
  }, [workflowFilter])

  const bySection = (section: IntegrationSection) =>
    filteredApps.filter((app) => app.section === section)

  if (isInvalidId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-6 text-sm text-slate-600">
        Identifiant de formulaire invalide.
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
        <p className="text-sm text-red-700">{error}</p>
        <button
          type="button"
          onClick={retry}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium"
        >
          Réessayer
        </button>
      </div>
    )
  }

  return (
    <FormEditorShell activeTab="integrate">
      <div className="af-scroll-stable h-full min-h-0 overflow-y-auto bg-slate-900">
        <div className="border-b border-white/10 px-6 py-5">
          <p className="mb-3 text-sm text-white/60">
            Formulaire : <span className="font-medium text-white">{form.title}</span>
          </p>
          <div className="mb-3 flex gap-2">
            <button
              type="button"
              onClick={() => setTab('integrations')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                tab === 'integrations'
                  ? 'bg-white text-slate-900'
                  : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <BoltIcon className="h-3.5 w-3.5" />
              Intégrations
            </button>
            <button
              type="button"
              onClick={() => setTab('workflows')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                tab === 'workflows'
                  ? 'bg-white text-slate-900'
                  : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <WorkflowNavIcon className="h-3.5 w-3.5" />
              Workflows 0
            </button>
          </div>
          <p className="text-sm text-white/70">
            {tab === 'integrations'
              ? 'Connectez AgenticForms à des applications tierces.'
              : 'Automatisez vos formulaires avec des workflows.'}{' '}
            <button type="button" className="underline decoration-white/30 underline-offset-2 hover:text-white">
              Aide ?
            </button>
          </p>
        </div>

        <div className="p-6">
          <div className="mx-auto max-w-6xl rounded-2xl bg-white p-6 shadow-sm sm:p-8">
            {tab === 'integrations' ? (
              <>
                <div className="mb-8 flex flex-col gap-3 sm:flex-row">
                  <label className="relative flex-1">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <SearchIcon />
                    </span>
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Rechercher..."
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#2563eb]"
                    />
                  </label>
                  <select
                    value={category}
                    onChange={(event) =>
                      setCategory(event.target.value as 'all' | IntegrationCategory)
                    }
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#2563eb]"
                  >
                    {integrationCategories.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <IntegrationSectionBlock title="Applications populaires" apps={bySection('popular')} />

                <IntegrationSectionBlock
                  title="Plus d’intégrations"
                  subtitle="Intégrations natives puissantes."
                  apps={bySection('more')}
                />

                <IntegrationSectionBlock
                  title="Applications tierces"
                  subtitle="Connectez-vous à des milliers d’apps via Zapier."
                  badges={
                    <>
                      <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-600">
                        By Zapier
                      </span>
                      <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-600">
                        By Make
                      </span>
                      <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-600">
                        By Relay.app
                      </span>
                    </>
                  }
                  apps={bySection('thirdParty')}
                />

                {filteredApps.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    Aucune intégration ne correspond à votre recherche.
                  </p>
                ) : (
                  <div className="mt-2">
                    <div className="relative my-6 text-center">
                      <div className="absolute inset-x-0 top-1/2 h-px bg-slate-200" />
                      <span className="relative bg-white px-3 text-xs font-medium text-slate-400">
                        Ou
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled
                      title="Bientôt disponible"
                      aria-label="Connectez 6 000+ autres apps avec Zapier — bientôt disponible"
                      className="relative flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm font-semibold text-slate-500"
                    >
                      <span className="absolute left-3 top-1/2 -translate-y-1/2">
                        <ComingSoonBadge />
                      </span>
                      <IntegrationBrandIcon id="zapier" className="h-5 w-5 opacity-70" />
                      Connectez 6 000+ autres apps avec Zapier →
                    </button>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <select
                    value={workflowFilter}
                    onChange={(event) =>
                      setWorkflowFilter(event.target.value as (typeof workflowCategories)[number])
                    }
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#2563eb]"
                  >
                    {workflowCategories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled
                    title="Bientôt disponible"
                    aria-label="Flux de travail vierge — bientôt disponible"
                    className="inline-flex cursor-not-allowed items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-400"
                  >
                    <ComingSoonBadge />
                    + Flux de travail vierge
                  </button>
                </div>

                {filteredWorkflows.map((group) => (
                  <section key={group.category} className="mb-10">
                    <div className="mb-4 flex items-center gap-2">
                      <h2 className="text-lg font-semibold text-slate-900">{group.category}</h2>
                      {group.badge ? (
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          {group.badge}
                        </span>
                      ) : null}
                      <ComingSoonBadge />
                    </div>
                    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                      {group.items.map((item) => (
                        <button
                          key={item.title}
                          type="button"
                          disabled
                          title="Bientôt disponible"
                          aria-label={`${item.title} — bientôt disponible`}
                          className="relative cursor-not-allowed rounded-xl border border-slate-200 bg-white p-4 text-left opacity-80"
                        >
                          <span className="absolute right-3 top-3">
                            <ComingSoonBadge />
                          </span>
                          <div className="mb-3 flex items-center gap-1.5 pr-16">
                            {item.steps.map((step, index) => (
                              <WorkflowStepIcon key={`${item.title}-${step}-${index}`} type={step} />
                            ))}
                          </div>
                          <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-500">
                            {item.description}
                          </p>
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </>
            )}
          </div>
        </div>
      </div>

      {connectAppId ? (
        <ConnectProviderFlow
          integrationId={connectAppId}
          onBack={dismissConnect}
          onClose={dismissConnect}
          onConnected={() => {
            dismissConnect()
            navigate(`/dashboard/forms/${formId}/edit`)
          }}
        />
      ) : null}
    </FormEditorShell>
  )
}
