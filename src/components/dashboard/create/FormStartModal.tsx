import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toUserFacingErrorMessage } from '../../../api/client'
import { useFormEditor } from '../forms/FormEditorContext'
import type { FormQuestion } from '../forms/formData'
import { ModalShell } from './ModalShell'
import { AiFormIcon, BlankFormIcon, ImportIcon } from './CreateOptionIcons'
import {
  ConnectAppsStack,
  ConnectIntegrationsModal,
  type ConnectIntegrationId,
  connectIntegrations,
} from './ConnectIntegrationsModal'
import { ConnectProviderFlow } from './ConnectProviderFlow'
import { ImportStartModal, type ImportStartOptionId } from './ImportStartModal'
import { ImportThirdPartyModal, type ImportProviderId, importProviders } from './ImportThirdPartyModal'
import { ImportProviderFlow } from './ImportProviderFlow'
import { ImportAgenticFormModal } from './ImportAgenticFormModal'
import {
  ImportTemplateModal,
  buildPagesFromTemplate,
  type FormTemplate,
} from './ImportTemplateModal'
import { SHOW_AI_FEATURES } from '../cdaUiFlags'

type FormStartModalProps = {
  onClose: () => void
}

const CONNECT_START_COMING_SOON = true

const formStartOptions = [
  {
    id: 'blank',
    title: 'Formulaire vierge',
    description: 'Partir de zéro',
    icon: 'blank' as const,
    iconBg: 'bg-amber-50 text-amber-600',
    comingSoon: false,
  },
  {
    id: 'ai',
    title: 'Créer avec l\'IA',
    description: 'Laissez l\'IA le construire pour vous',
    icon: 'ai' as const,
    iconBg: 'bg-violet-50 text-violet-600',
    comingSoon: !SHOW_AI_FEATURES,
  },
  {
    id: 'connect',
    title: 'Se connecter',
    description: 'Avec des applications tierces',
    icon: 'connect' as const,
    iconBg: 'bg-transparent',
    comingSoon: CONNECT_START_COMING_SOON,
  },
] as const

function ComingSoonBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/90 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-3 w-3"
        aria-hidden="true"
      >
        <rect x="5" y="11" width="14" height="10" rx="2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </svg>
      Bientôt
    </span>
  )
}

type Step =
  | 'start'
  | 'pick'
  | 'provider'
  | 'import'
  | 'import-agentic'
  | 'import-thirdparty'
  | 'import-provider'
  | 'import-template'

export function FormStartModal({ onClose }: FormStartModalProps) {
  const navigate = useNavigate()
  const { createFormOnApi, isSaving } = useFormEditor()
  const [step, setStep] = useState<Step>('start')
  const [providerId, setProviderId] = useState<ConnectIntegrationId | null>(null)
  const [importProviderId, setImportProviderId] = useState<ImportProviderId | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function persistAndOpen(options: {
    title: string
    themeId?: 'light' | 'dark'
    prompt_ia?: string | null
    id_agent?: number | null
    questions?: FormQuestion[]
    pages?: ReturnType<typeof buildPagesFromTemplate>
    query?: string
  }) {
    setError(null)
    try {
      const form = await createFormOnApi({
        title: options.title,
        themeId: options.themeId ?? 'light',
        prompt_ia: options.prompt_ia,
        id_agent: options.id_agent,
        questions: options.questions,
        pages: options.pages,
      })
      onClose()
      navigate(`/dashboard/forms/${form.id_form}/edit${options.query ?? '?rename=1'}`)
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    }
  }

  function finishConnect(integrationId: ConnectIntegrationId) {
    const integration = connectIntegrations.find((item) => item.id === integrationId)
    void persistAndOpen({
      title: integration ? `Formulaire ${integration.name}` : 'Mon formulaire',
      prompt_ia: integration
        ? `Créé via connexion ${integration.name}`
        : 'Créé via connexion tierce',
    })
  }

  function finishThirdPartyImport(provider: ImportProviderId) {
    const meta = importProviders.find((item) => item.id === provider)
    const questions: FormQuestion[] = [
      {
        id_question: Date.now(),
        texte_question: 'Votre nom',
        type_question: 'texte',
        ordre: 1,
        required: true,
      },
      {
        id_question: Date.now() + 1,
        texte_question: 'Votre e-mail',
        type_question: 'email',
        ordre: 2,
        required: true,
      },
      {
        id_question: Date.now() + 2,
        texte_question: 'Votre message',
        type_question: 'texte',
        ordre: 3,
        required: false,
      },
    ]
    void persistAndOpen({
      title: meta ? `Import ${meta.name}` : 'Formulaire importé',
      prompt_ia: `Importé depuis ${meta?.name ?? provider}`,
      questions,
    })
  }

  function finishAgenticImport(payload: { name: string; fileName: string }) {
    const questions: FormQuestion[] = [
      {
        id_question: Date.now(),
        texte_question: 'Votre nom',
        type_question: 'texte',
        ordre: 1,
        required: true,
      },
      {
        id_question: Date.now() + 1,
        texte_question: 'Votre e-mail',
        type_question: 'email',
        ordre: 2,
        required: true,
      },
    ]
    void persistAndOpen({
      title: payload.name,
      prompt_ia: `Import fichier AgenticForms: ${payload.fileName}`,
      questions,
    })
  }

  function finishTemplate(template: FormTemplate) {
    const pages = buildPagesFromTemplate(template)
    void persistAndOpen({
      title: template.title,
      themeId: 'dark',
      prompt_ia: `Créé depuis le modèle: ${template.title}`,
      id_agent: 1,
      pages,
      query: '?rename=1&agent=1',
    })
  }

  function handleImportSelect(id: ImportStartOptionId) {
    if (id === 'ai') {
      void persistAndOpen({
        title: 'Mon formulaire',
        prompt_ia: 'Import de questions en masse via Agent IA',
        id_agent: 1,
        query: '?rename=1&agent=1',
      })
      return
    }
    if (id === 'pdf') {
      onClose()
      navigate('/dashboard/forms/new/import/pdf')
      return
    }
    if (id === 'agentic') {
      setStep('import-agentic')
      return
    }
    if (id === 'template') {
      setStep('import-template')
      return
    }
    setStep('import-thirdparty')
  }

  const handleOptionClick = (id: (typeof formStartOptions)[number]['id']) => {
    if (id === 'blank') {
      onClose()
      navigate('/dashboard/forms/new/theme')
      return
    }
    if (id === 'ai') {
      if (!SHOW_AI_FEATURES) return
      void persistAndOpen({
        title: 'Mon formulaire',
        prompt_ia: 'Création via Agent IA',
        id_agent: 1,
        query: '?rename=1&agent=1',
      })
      return
    }
    if (id === 'connect') {
      if (CONNECT_START_COMING_SOON) return
      setStep('pick')
    }
  }

  if (step === 'import-provider' && importProviderId) {
    return (
      <ImportProviderFlow
        providerId={importProviderId}
        onBack={() => {
          setStep('import-thirdparty')
          setImportProviderId(null)
        }}
        onClose={onClose}
        onImported={finishThirdPartyImport}
      />
    )
  }

  if (step === 'import-thirdparty') {
    return (
      <ImportThirdPartyModal
        onBack={() => setStep('import')}
        onClose={onClose}
        onSelect={(id) => {
          if (id === 'googleforms') {
            onClose()
            navigate('/dashboard/forms/new/import/ai?tab=form&source=googleforms')
            return
          }
          setImportProviderId(id)
          setStep('import-provider')
        }}
      />
    )
  }

  if (step === 'import-agentic') {
    return (
      <ImportAgenticFormModal
        onBack={() => setStep('import')}
        onClose={onClose}
        onCreate={finishAgenticImport}
      />
    )
  }

  if (step === 'import-template') {
    return (
      <ImportTemplateModal
        onBack={() => setStep('import')}
        onClose={onClose}
        onUseTemplate={finishTemplate}
      />
    )
  }

  if (step === 'import') {
    return (
      <ImportStartModal
        onBack={() => setStep('start')}
        onClose={onClose}
        onSelect={handleImportSelect}
      />
    )
  }

  if (step === 'provider' && providerId) {
    return (
      <ConnectProviderFlow
        integrationId={providerId}
        onBack={() => {
          setStep('pick')
          setProviderId(null)
        }}
        onClose={onClose}
        onConnected={finishConnect}
      />
    )
  }

  if (step === 'pick') {
    return (
      <ConnectIntegrationsModal
        onBack={() => setStep('start')}
        onClose={onClose}
        onSelect={(id) => {
          setProviderId(id)
          setStep('provider')
        }}
        onMoreIntegrations={() => {
          onClose()
          navigate('/dashboard/forms/new/theme')
        }}
      />
    )
  }

  return (
    <ModalShell title="Choisissez comment commencer" onClose={onClose} maxWidth="xl">
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
      {isSaving && (
        <p className="mb-4 text-center text-sm font-medium text-slate-500">Création du formulaire…</p>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        {formStartOptions.map(({ id, title, description, icon, iconBg, comingSoon }) => (
          <button
            key={id}
            type="button"
            disabled={isSaving || comingSoon}
            title={comingSoon ? 'Bientôt disponible' : undefined}
            aria-label={comingSoon ? `${title} — bientôt disponible` : title}
            onClick={() => handleOptionClick(id)}
            className={`relative flex flex-col items-center rounded-xl border border-slate-200 px-4 py-8 text-center transition disabled:cursor-not-allowed ${
              comingSoon
                ? 'cursor-not-allowed opacity-70'
                : 'hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60'
            }`}
          >
            {comingSoon ? (
              <span className="absolute left-3 top-3">
                <ComingSoonBadge />
              </span>
            ) : null}
            {icon === 'connect' ? (
              <span className="mb-4">
                <ConnectAppsStack />
              </span>
            ) : (
              <span
                className={`mb-4 flex h-14 w-14 items-center justify-center rounded-xl ${iconBg}`}
              >
                {icon === 'blank' ? (
                  <BlankFormIcon className="h-7 w-7" />
                ) : (
                  <AiFormIcon className="h-7 w-7" />
                )}
              </span>
            )}
            <span className="text-sm font-semibold text-slate-900">{title}</span>
            <span className="mt-1 text-xs text-slate-500">{description}</span>
          </button>
        ))}
      </div>

      <button
        type="button"
        disabled
        title="Bientôt disponible"
        aria-label="Importer depuis d'autres sources — bientôt disponible"
        className="mt-6 flex w-full cursor-not-allowed items-center justify-center gap-2 text-sm font-medium text-slate-400"
      >
        <ComingSoonBadge />
        <ImportIcon />
        Importer depuis d&apos;autres sources
      </button>
    </ModalShell>
  )
}
