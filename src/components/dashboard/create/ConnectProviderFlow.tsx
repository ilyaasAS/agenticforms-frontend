import { useState, type ReactNode } from 'react'
import { IntegrationBrandIcon } from '../forms/integrationIcons'
import {
  connectIntegrations,
  type ConnectIntegrationId,
} from './ConnectIntegrationsModal'
import { mockUser } from '../accountData'

type ConnectProviderFlowProps = {
  integrationId: ConnectIntegrationId
  onBack: () => void
  onClose: () => void
  onConnected: (integrationId: ConnectIntegrationId) => void
}

type FlowStep = 'intro' | 'auth'

const introCopy: Record<
  ConnectIntegrationId,
  { steps: [string, string, string]; cta: string; accent: string }
> = {
  airtable: {
    steps: [
      'Choisissez certaines ou toutes vos bases Airtable',
      'Accordez l’accès à AgenticForms',
      'Glissez-déposez vos champs !',
    ],
    cta: 'Se connecter à Airtable',
    accent: 'text-pink-500',
  },
  notion: {
    steps: [
      'Connectez votre espace Notion',
      'Autorisez AgenticForms',
      'Glissez-déposez vos questions !',
    ],
    cta: 'Se connecter à Notion',
    accent: 'text-slate-900',
  },
  googlesheets: {
    steps: [
      'Choisissez votre compte',
      'Accordez l’accès à AgenticForms',
      'Glissez-déposez vos questions !',
    ],
    cta: 'Se connecter à Google Sheets',
    accent: 'text-emerald-600',
  },
  hubspot: {
    steps: [
      'Connectez votre compte HubSpot',
      'Choisissez vos objets CRM',
      'Synchronisez les réponses',
    ],
    cta: 'Continuer vers HubSpot',
    accent: 'text-orange-500',
  },
  smartsuite: {
    steps: [
      'Entrez votre clé API',
      'Indiquez votre Workspace ID',
      'Glissez-déposez vos champs !',
    ],
    cta: 'Connecter',
    accent: 'text-blue-600',
  },
  monday: {
    steps: [
      'Sélectionnez votre compte',
      'Copiez / collez votre clé d’accès',
      'Glissez-déposez vos questions !',
    ],
    cta: 'Connecter',
    accent: 'text-rose-500',
  },
  attio: {
    steps: [
      'Sélectionnez votre espace de travail',
      'Confirmez l’accès pour AgenticForms',
      'Glissez-déposez vos questions !',
    ],
    cta: 'Se connecter à Attio',
    accent: 'text-slate-800',
  },
  salesforce: {
    steps: [
      'Connectez votre compte Salesforce',
      'Mappez les propriétés aux questions',
      'Synchronisez les réponses vers Salesforce',
    ],
    cta: 'Se connecter à Salesforce',
    accent: 'text-sky-600',
  },
}

function ProgressDots({ total = 3, active = 0 }: { total?: number; active?: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, index) => (
        <span
          key={index}
          className={
            index === active
              ? 'h-1.5 w-5 rounded-full bg-slate-400'
              : 'h-1.5 w-1.5 rounded-full bg-slate-300'
          }
        />
      ))}
    </div>
  )
}

function SecurityNote() {
  return (
    <p className="mt-4 flex items-start gap-2 text-xs text-slate-500">
      <span aria-hidden="true">🔒</span>
      AgenticForms applique des mesures de sécurité strictes pour protéger et chiffrer vos
      identifiants. Lisez notre engagement en matière de{' '}
      <span className="underline">sécurité des données</span>.
    </p>
  )
}

function Shell({
  title,
  onBack,
  onClose,
  children,
  footer,
  wide,
}: {
  title: string
  onBack: () => void
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className={`flex max-h-[92vh] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ${
          wide ? 'max-w-3xl' : 'max-w-xl'
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            aria-label="Retour"
          >
            ←
          </button>
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer}
      </div>
    </div>
  )
}

function IntroIllustration({
  integrationId,
  steps,
  accent,
}: {
  integrationId: ConnectIntegrationId
  steps: [string, string, string]
  accent: string
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {steps.map((step, index) => (
          <div key={step} className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="mb-2 flex h-10 items-center justify-center rounded-md bg-slate-50">
              <IntegrationBrandIcon id={integrationId} className="h-6 w-6" />
            </div>
            <p className={`text-xs font-bold ${accent}`}>
              {index + 1}. {step}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-center text-xs font-semibold text-slate-400">AgenticForms</p>
    </div>
  )
}

function AirtableAuth({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('')
  return (
    <div className="mx-auto w-full max-w-sm py-2 text-center">
      <div className="mb-4 flex items-center justify-center gap-2">
        <IntegrationBrandIcon id="airtable" className="h-8 w-8" />
        <span className="text-xl font-bold text-slate-900">Airtable</span>
      </div>
      <h3 className="text-xl font-semibold text-slate-900">Bienvenue sur Airtable</h3>
      <label className="mt-6 block text-left text-sm font-medium text-slate-700">
        Adresse e-mail
      </label>
      <input
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="Adresse e-mail"
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-sky-400"
      />
      <button
        type="button"
        disabled={!email.trim()}
        onClick={onDone}
        className={`mt-3 w-full rounded-lg py-2.5 text-sm font-semibold text-white ${
          email.trim() ? 'bg-sky-500 hover:bg-sky-600' : 'cursor-not-allowed bg-sky-200'
        }`}
      >
        Continuer
      </button>
      <p className="my-3 text-sm text-slate-400">ou</p>
      <div className="space-y-2">
        {['Continuer avec l’authentification unique', 'Continuer avec Google', 'Continuer avec Apple'].map(
          (label) => (
            <button
              key={label}
              type="button"
              onClick={onDone}
              className="w-full rounded-lg border border-slate-300 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              {label}
            </button>
          ),
        )}
      </div>
      <p className="mt-4 text-[11px] text-slate-400">
        En vous inscrivant, vous acceptez les conditions de service et la politique de
        confidentialité.
      </p>
    </div>
  )
}

function NotionAuth({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('')
  return (
    <div className="mx-auto w-full max-w-md py-2 text-center">
      <IntegrationBrandIcon id="notion" className="mx-auto h-8 w-8" />
      <h3 className="mt-4 text-2xl font-bold text-slate-900">Votre espace de travail avec l’IA.</h3>
      <p className="mt-1 text-sm text-slate-500">Connectez-vous à votre compte Notion</p>
      <label className="mt-6 block text-left text-sm font-medium text-slate-700">E-mail</label>
      <input
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="Tapez votre adresse e-mail..."
        className="mt-1 w-full rounded-lg border border-[#2563eb] px-3 py-2.5 text-sm outline-none"
      />
      <p className="mt-1 text-left text-xs text-slate-400">
        Utilisez une adresse e-mail de votre organisation pour collaborer facilement.
      </p>
      <button
        type="button"
        disabled={!email.trim()}
        onClick={onDone}
        className={`mt-4 w-full rounded-lg py-2.5 text-sm font-semibold text-white ${
          email.trim() ? 'bg-[#2563eb] hover:bg-blue-700' : 'cursor-not-allowed bg-blue-200'
        }`}
      >
        Continuer
      </button>
      <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        ou continuer avec
        <span className="h-px flex-1 bg-slate-200" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        {['Google', 'Apple', 'Microsoft'].map((label) => (
          <button
            key={label}
            type="button"
            onClick={onDone}
            className="rounded-lg border border-slate-200 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {['Clé d’accès', 'SSO'].map((label) => (
          <button
            key={label}
            type="button"
            onClick={onDone}
            className="rounded-lg border border-slate-200 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

function GoogleAuth({ onDone }: { onDone: () => void }) {
  return (
    <div className="flex min-h-[360px] items-center justify-center rounded-xl bg-[#1f1f1f] p-4 text-white">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-700 bg-[#0f0f0f]">
        <div className="grid gap-0 md:grid-cols-2">
          <div className="border-b border-slate-800 p-6 md:border-b-0 md:border-r">
            <p className="text-sm text-slate-300">Se connecter avec Google</p>
            <h3 className="mt-6 text-2xl font-semibold">Sélectionnez un compte</h3>
            <p className="mt-2 text-sm text-slate-400">
              Accéder à l’application <span className="text-sky-400">AgenticForms</span>
            </p>
          </div>
          <div className="p-2">
            <button
              type="button"
              onClick={onDone}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left hover:bg-slate-800"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-500 text-sm font-bold">
                {mockUser.firstName[0]}
              </span>
              <span>
                <span className="block text-sm font-medium">
                  {mockUser.firstName} {mockUser.lastName.toUpperCase()}
                </span>
                <span className="block text-xs text-slate-400">{mockUser.email}</span>
              </span>
            </button>
            <div className="mx-3 border-t border-slate-800" />
            <button
              type="button"
              onClick={onDone}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm hover:bg-slate-800"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-700">
                +
              </span>
              Utiliser un autre compte
            </button>
          </div>
        </div>
        <p className="border-t border-slate-800 px-6 py-3 text-xs text-slate-500">
          Avant d’utiliser AgenticForms, vous pouvez consulter ses règles de confidentialité et
          conditions d’utilisation.
        </p>
      </div>
    </div>
  )
}

function HubspotAuth({ onDone }: { onDone: () => void }) {
  return (
    <div className="flex min-h-[380px] flex-col items-center justify-center py-6 text-center">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-[#ECB22E]">
          AF
        </span>
        <span className="text-orange-400">···</span>
        <IntegrationBrandIcon id="hubspot" className="h-12 w-12" />
      </div>
      <p className="text-sm text-slate-700">
        Connexion de votre <span className="font-semibold">compte AgenticForms</span> à{' '}
        <span className="font-semibold">HubSpot</span>
      </p>
      <button
        type="button"
        onClick={onDone}
        className="mt-8 w-full max-w-sm rounded-lg bg-[#ff7a59] py-3 text-sm font-semibold text-white hover:bg-[#f2653f]"
      >
        Créer un nouveau compte HubSpot
      </button>
      <button
        type="button"
        onClick={onDone}
        className="mt-3 w-full max-w-sm rounded-lg bg-slate-700 py-3 text-sm font-semibold text-white hover:bg-slate-800"
      >
        Se connecter à votre compte HubSpot
      </button>
      <p className="mt-10 text-xs text-slate-400">
        Copyright © 2026 HubSpot, Inc. All Rights Reserved
      </p>
    </div>
  )
}

function AttioAuth({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('')
  return (
    <div className="rounded-xl bg-black px-6 py-10 text-center text-white">
      <div className="mb-6 flex items-center justify-center gap-2">
        <IntegrationBrandIcon id="attio" className="h-6 w-6" />
        <span className="text-lg font-semibold tracking-wide">attio</span>
      </div>
      <h3 className="text-3xl font-semibold">Sign in</h3>
      <button
        type="button"
        onClick={onDone}
        className="mt-8 w-full rounded-lg border border-slate-700 bg-[#111] py-3 text-sm font-medium hover:bg-slate-900"
      >
        Sign in with Google
      </button>
      <div className="relative mt-4">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
          ✉
        </span>
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Enter your work email address"
          className="w-full rounded-lg border border-sky-500 bg-[#111] py-3 pl-9 pr-3 text-sm text-white outline-none placeholder:text-slate-500"
        />
      </div>
      <button
        type="button"
        disabled={!email.trim()}
        onClick={onDone}
        className={`mt-3 w-full rounded-lg py-3 text-sm font-semibold ${
          email.trim() ? 'bg-[#3B82F6] hover:bg-blue-600' : 'cursor-not-allowed bg-blue-900/50 text-slate-400'
        }`}
      >
        Continue
      </button>
      <p className="mt-6 text-[11px] text-slate-500">
        By proceeding you acknowledge that you agree to our Services Agreement.
      </p>
    </div>
  )
}

function SalesforceAuth({ onDone }: { onDone: () => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  return (
    <div className="mx-auto w-full max-w-sm py-2">
      <div className="mb-4 flex justify-center">
        <IntegrationBrandIcon id="salesforce" className="h-10 w-10" />
      </div>
      <h3 className="text-center text-lg font-semibold text-slate-900">Connexion à Salesforce</h3>
      <label className="mt-5 block text-sm font-medium text-slate-700">Nom d’utilisateur</label>
      <input
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        className="mt-1 w-full rounded-md border border-sky-300 px-3 py-2.5 text-sm outline-none focus:border-sky-500"
      />
      <label className="mt-3 block text-sm font-medium text-slate-700">Mot de passe</label>
      <input
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-sky-500"
      />
      <button
        type="button"
        disabled={!username.trim() || !password.trim()}
        onClick={onDone}
        className={`mt-4 w-full rounded-md py-2.5 text-sm font-semibold text-white ${
          username.trim() && password.trim()
            ? 'bg-[#0176d3] hover:bg-[#015ba3]'
            : 'cursor-not-allowed bg-sky-200'
        }`}
      >
        Se connecter
      </button>
      <label className="mt-3 flex items-center gap-2 text-sm text-slate-600">
        <input type="checkbox" className="rounded border-slate-300" />
        Mémoriser mes informations
      </label>
      <div className="mt-3 flex justify-between text-xs text-[#0176d3]">
        <button type="button">Mot de passe oublié ?</button>
        <button type="button">Utiliser un domaine personnalisé</button>
      </div>
    </div>
  )
}

function ApiKeyIntro({
  integrationId,
  fields,
  help,
  onConnect,
}: {
  integrationId: ConnectIntegrationId
  fields: { key: string; label: string; placeholder: string }[]
  help: string
  onConnect: (values: Record<string, string>) => void
}) {
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(fields.map((field) => [field.key, ''])),
  )
  const canConnect = fields.every((field) => values[field.key]?.trim())

  return (
    <div>
      <div className="space-y-4">
        {fields.map((field) => (
          <div key={field.key}>
            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
              {field.label} <span className="text-rose-500">*</span>
            </label>
            <input
              value={values[field.key]}
              onChange={(event) =>
                setValues((current) => ({ ...current, [field.key]: event.target.value }))
              }
              placeholder={field.placeholder}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
            />
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-xl border border-sky-100 bg-sky-50 px-3 py-3 text-sm text-sky-900">
        <p className="font-semibold">Besoin d’aide pour les trouver ?</p>
        <p className="mt-1 text-sky-800">{help}</p>
      </div>
      {integrationId === 'monday' ? (
        <div className="mt-4">
          <IntroIllustration
            integrationId="monday"
            steps={introCopy.monday.steps}
            accent={introCopy.monday.accent}
          />
        </div>
      ) : null}
      <SecurityNote />
      <div className="mt-5 flex items-center justify-between">
        <ProgressDots />
        <button
          type="button"
          disabled={!canConnect}
          onClick={() => onConnect(values)}
          className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${
            canConnect
              ? 'bg-[#ECB22E] text-slate-900 hover:bg-[#d9a329]'
              : 'cursor-not-allowed bg-[#f5e6c8] text-slate-400'
          }`}
        >
          Connecter
        </button>
      </div>
    </div>
  )
}

export function ConnectProviderFlow({
  integrationId,
  onBack,
  onClose,
  onConnected,
}: ConnectProviderFlowProps) {
  const meta = connectIntegrations.find((item) => item.id === integrationId)!
  const copy = introCopy[integrationId]
  const [step, setStep] = useState<FlowStep>(
    integrationId === 'smartsuite' || integrationId === 'monday' ? 'intro' : 'intro',
  )
  const [sandbox, setSandbox] = useState(false)
  const [apiDone, setApiDone] = useState(false)

  const isApiKeyFlow = integrationId === 'smartsuite' || integrationId === 'monday'

  function finish() {
    onConnected(integrationId)
  }

  if (isApiKeyFlow && !apiDone) {
    return (
      <Shell title={`Connecter ${meta.name}`} onBack={onBack} onClose={onClose}>
        <ApiKeyIntro
          integrationId={integrationId}
          fields={
            integrationId === 'smartsuite'
              ? [
                  { key: 'apiKey', label: 'Clé API', placeholder: 'Votre clé API SmartSuite' },
                  { key: 'workspaceId', label: 'Workspace ID', placeholder: 'Votre workspace ID' },
                ]
              : [{ key: 'apiKey', label: 'Clé API', placeholder: 'Votre clé API Monday' }]
          }
          help={
            integrationId === 'smartsuite'
              ? 'Consultez le centre d’aide SmartSuite pour récupérer votre workspace ID et votre clé API.'
              : 'Consultez cet article d’aide pour trouver votre clé API.'
          }
          onConnect={() => {
            setApiDone(true)
            finish()
          }}
        />
      </Shell>
    )
  }

  if (step === 'auth') {
    const authBack = () => setStep('intro')
    if (integrationId === 'airtable') {
      return (
        <Shell title="Connexion Airtable" onBack={authBack} onClose={onClose}>
          <AirtableAuth onDone={finish} />
        </Shell>
      )
    }
    if (integrationId === 'notion') {
      return (
        <Shell title="Connexion Notion" onBack={authBack} onClose={onClose}>
          <NotionAuth onDone={finish} />
        </Shell>
      )
    }
    if (integrationId === 'googlesheets') {
      return (
        <Shell title="Connexion Google" onBack={authBack} onClose={onClose} wide>
          <GoogleAuth onDone={finish} />
        </Shell>
      )
    }
    if (integrationId === 'hubspot') {
      return (
        <Shell title="Connexion HubSpot" onBack={authBack} onClose={onClose}>
          <HubspotAuth onDone={finish} />
        </Shell>
      )
    }
    if (integrationId === 'attio') {
      return (
        <Shell title="Connexion Attio" onBack={authBack} onClose={onClose}>
          <AttioAuth onDone={finish} />
        </Shell>
      )
    }
    if (integrationId === 'salesforce') {
      return (
        <Shell title="Connexion Salesforce" onBack={authBack} onClose={onClose}>
          <SalesforceAuth onDone={finish} />
        </Shell>
      )
    }
  }

  return (
    <Shell
      title={`Connecter ${meta.name}`}
      onBack={onBack}
      onClose={onClose}
      wide
      footer={
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-3">
          <ProgressDots />
          <button
            type="button"
            onClick={() => setStep('auth')}
            className="rounded-xl bg-[#ECB22E] px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-[#d9a329]"
          >
            {copy.cta}
          </button>
        </div>
      }
    >
      <IntroIllustration
        integrationId={integrationId}
        steps={copy.steps}
        accent={copy.accent}
      />
      {integrationId === 'salesforce' ? (
        <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={sandbox}
            onChange={(event) => setSandbox(event.target.checked)}
            className="rounded border-slate-300"
          />
          Se connecter à une organisation sandbox
        </label>
      ) : null}
      <SecurityNote />
    </Shell>
  )
}
