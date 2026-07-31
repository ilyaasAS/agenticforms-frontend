import { useState, type ReactNode } from 'react'
import {
  AgenticFormsBadge,
  GoogleFormsIcon,
  JotformIcon,
  SurveyMonkeyIcon,
  TypeformIcon,
} from './ImportBrandIcons'
import {
  importProviders,
  type ImportProviderId,
} from './ImportThirdPartyModal'
import { mockUser } from '../accountData'

type ImportProviderFlowProps = {
  providerId: ImportProviderId
  onBack: () => void
  onClose: () => void
  onImported: (providerId: ImportProviderId) => void
}

type FlowStep = 'intro' | 'auth' | 'credentials'

function Shell({
  title,
  onBack,
  onClose,
  children,
  footer,
}: {
  title: string
  onBack: () => void
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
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

function SecurityNote() {
  return (
    <p className="mt-4 flex items-start gap-2 text-xs text-slate-500">
      <span aria-hidden="true">🔒</span>
      AgenticForms applique des mesures de sécurité strictes pour protéger et chiffrer vos
      identifiants. Lisez notre engagement en matière de{' '}
      <span className="underline decoration-dotted">sécurité des données</span>.
    </p>
  )
}

function ProviderMark({ id }: { id: ImportProviderId }) {
  if (id === 'typeform') return <TypeformIcon className="h-12 w-12" />
  if (id === 'jotform') return <JotformIcon className="h-12 w-12" />
  if (id === 'surveymonkey') return <SurveyMonkeyIcon className="h-12 w-12" />
  return <GoogleFormsIcon className="h-12 w-12" />
}

function MigrateBanner({
  providerId,
  title,
  subtitle,
}: {
  providerId: ImportProviderId
  title: string
  subtitle: string
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-8 text-center">
      <div className="mb-4 flex items-center justify-center gap-4">
        <ProviderMark id={providerId} />
        <span className="text-xl text-slate-400">→</span>
        <AgenticFormsBadge />
      </div>
      <h3 className="text-xl font-bold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
    </div>
  )
}

function TypeformAuth({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('')
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      <div className="grid md:grid-cols-2">
        <div className="bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Typeform</p>
          <h3 className="mt-4 text-2xl font-bold text-slate-900">Connexion</h3>
          <p className="mt-1 text-sm text-slate-500">
            Créez des formulaires, collectez des réponses et automatisez vos workflows.
          </p>
          <div className="mt-5 space-y-2">
            {['Continuer avec Google', 'Continuer avec Microsoft'].map((label) => (
              <button
                key={label}
                type="button"
                onClick={onDone}
                className="w-full rounded-full border border-slate-300 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                {label}
              </button>
            ))}
          </div>
          <label className="mt-5 block text-left text-sm font-medium text-slate-700">E-mail</label>
          <input
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Entrez votre adresse e-mail"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-violet-400"
          />
          <button
            type="button"
            disabled={!email.trim()}
            onClick={onDone}
            className={`mt-3 w-full rounded-lg py-2.5 text-sm font-semibold text-white ${
              email.trim() ? 'bg-[#262627] hover:bg-black' : 'cursor-not-allowed bg-slate-300'
            }`}
          >
            Continuer avec e-mail
          </button>
          <button
            type="button"
            onClick={onDone}
            className="mt-4 w-full text-center text-sm text-slate-600 underline"
          >
            Connexion avec SSO
          </button>
        </div>
        <div className="hidden bg-[#5C4B8A] p-6 text-white md:block">
          <p className="text-lg font-semibold leading-snug">
            Continuez à explorer des fonctionnalités puissantes pour collecter des données
            facilement
          </p>
          <div className="mt-6 rounded-xl border border-white/30 bg-white/10 p-4">
            <p className="font-semibold">Automatiser les workflows</p>
            <p className="mt-1 text-sm text-white/80">
              Utilisez l’IA pour détecter des tendances et déclencher des suivis
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function GoogleFormsAuth({ onDone }: { onDone: () => void }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
      <GoogleFormsIcon className="mx-auto h-12 w-12" />
      <h3 className="mt-4 text-lg font-semibold text-slate-900">Importer depuis Google Forms</h3>
      <button
        type="button"
        onClick={onDone}
        className="mt-6 inline-flex items-center gap-3 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-sm hover:bg-slate-50"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-red-500 via-yellow-400 to-blue-500 text-[10px] font-bold text-white">
          G
        </span>
        Se connecter avec Google
      </button>
      <SecurityNote />
      <p className="mt-2 text-xs text-slate-400">
        Compte détecté : {mockUser.firstName} ({mockUser.email})
      </p>
    </div>
  )
}

function JotformCredentials({
  onConnect,
}: {
  onConnect: () => void
}) {
  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [region, setRegion] = useState('United States')
  const canConnect = apiKey.trim().length > 0

  return (
    <div>
      <MigrateBanner
        providerId="jotform"
        title="Importer depuis Jotform"
        subtitle="Import en masse de formulaires"
      />
      <label className="mt-5 block text-sm font-medium text-slate-800">
        Clé API <span className="text-red-500">*</span>
      </label>
      <p className="mt-1 text-xs text-slate-500">
        Vous pouvez créer une clé API Jotform{' '}
        <span className="underline">ici</span>
      </p>
      <div className="relative mt-2">
        <input
          type={showKey ? 'text' : 'password'}
          value={apiKey}
          onChange={(event) => setApiKey(event.target.value)}
          placeholder="Votre clé API Jotform"
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-10 text-sm outline-none focus:border-amber-400"
        />
        <button
          type="button"
          onClick={() => setShowKey((value) => !value)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
          aria-label="Afficher la clé"
        >
          👁
        </button>
      </div>
      <label className="mt-4 block text-sm font-medium text-slate-800">Région</label>
      <select
        value={region}
        onChange={(event) => setRegion(event.target.value)}
        className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none"
      >
        <option>United States</option>
        <option>Europe</option>
      </select>
      <SecurityNote />
      <div className="mt-5 flex justify-end">
        <button
          type="button"
          disabled={!canConnect}
          onClick={onConnect}
          className={`rounded-lg px-5 py-2.5 text-sm font-semibold ${
            canConnect
              ? 'bg-amber-300 text-slate-900 hover:bg-amber-400'
              : 'cursor-not-allowed bg-amber-100 text-white'
          }`}
        >
          Connecter
        </button>
      </div>
    </div>
  )
}

function SurveyMonkeyCredentials({ onConnect }: { onConnect: () => void }) {
  const [token, setToken] = useState('')
  const [showToken, setShowToken] = useState(false)
  const [region, setRegion] = useState('United States')
  const canConnect = token.trim().length > 0

  return (
    <div>
      <MigrateBanner
        providerId="surveymonkey"
        title="Importer depuis SurveyMonkey"
        subtitle="Migrer vos enquêtes"
      />
      <div className="mt-5 space-y-5">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-slate-100 text-xs font-semibold text-slate-600">
              1
            </span>
            <p className="text-sm font-semibold text-slate-900">
              Créez une app privée avec le scope{' '}
              <span className="rounded bg-sky-100 px-1 text-sky-700">View Surveys</span>
            </p>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-black"
          >
            ↗ Créer une app privée
          </button>
          <p className="mt-2 text-xs text-slate-500">
            Ensuite, ouvrez les paramètres et activez le scope « View Surveys ».
          </p>
        </div>

        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-slate-100 text-xs font-semibold text-slate-600">
              2
            </span>
            <p className="text-sm font-semibold text-slate-900">Fournir les détails de l’app</p>
          </div>
          <label className="block text-sm font-medium text-slate-800">
            Access token <span className="text-red-500">*</span>
          </label>
          <div className="relative mt-2">
            <input
              type={showToken ? 'text' : 'password'}
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="ex. bYXfVR5BTwbfB.casGmV3G1ZYNZ..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-10 text-sm outline-none focus:border-amber-400"
            />
            <button
              type="button"
              onClick={() => setShowToken((value) => !value)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              aria-label="Afficher le token"
            >
              👁
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Allez dans l’onglet settings de votre app SurveyMonkey et copiez l’access token.
          </p>
          <label className="mt-4 block text-sm font-medium text-slate-800">
            Région <span className="ml-1 text-slate-400">(?)</span>
          </label>
          <select
            value={region}
            onChange={(event) => setRegion(event.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none"
          >
            <option>United States</option>
            <option>Europe</option>
          </select>
        </div>
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          disabled={!canConnect}
          onClick={onConnect}
          className={`rounded-lg px-5 py-2.5 text-sm font-semibold ${
            canConnect
              ? 'bg-amber-300 text-slate-900 hover:bg-amber-400'
              : 'cursor-not-allowed bg-amber-100 text-white'
          }`}
        >
          Connecter
        </button>
      </div>
    </div>
  )
}

export function ImportProviderFlow({
  providerId,
  onBack,
  onClose,
  onImported,
}: ImportProviderFlowProps) {
  const provider = importProviders.find((item) => item.id === providerId)
  const [step, setStep] = useState<FlowStep>(
    providerId === 'jotform' || providerId === 'surveymonkey' ? 'credentials' : 'intro',
  )

  const title = `Migrer ${provider?.name ?? 'formulaire'}`

  if (step === 'auth') {
    return (
      <Shell
        title={title}
        onBack={() => setStep('intro')}
        onClose={onClose}
      >
        {providerId === 'googleforms' ? (
          <GoogleFormsAuth onDone={() => onImported(providerId)} />
        ) : (
          <TypeformAuth onDone={() => onImported(providerId)} />
        )}
      </Shell>
    )
  }

  if (step === 'credentials') {
    return (
      <Shell title={title} onBack={onBack} onClose={onClose}>
        {providerId === 'jotform' ? (
          <JotformCredentials onConnect={() => onImported(providerId)} />
        ) : (
          <SurveyMonkeyCredentials onConnect={() => onImported(providerId)} />
        )}
      </Shell>
    )
  }

  // intro for typeform / googleforms
  const introCopy =
    providerId === 'googleforms'
      ? {
          title: 'Importer depuis Google Forms',
          subtitle: 'Importer un formulaire Google',
          cta: 'Se connecter avec Google',
        }
      : {
          title: 'Importer depuis Typeform',
          subtitle: 'Import en masse de formulaires et réponses',
          cta: 'Se connecter à Typeform',
        }

  return (
    <Shell
      title={title}
      onBack={onBack}
      onClose={onClose}
      footer={
        <div className="flex justify-end border-t border-slate-100 px-5 py-4">
          <button
            type="button"
            onClick={() => setStep('auth')}
            className="rounded-lg bg-amber-300 px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-amber-400"
          >
            {introCopy.cta}
          </button>
        </div>
      }
    >
      <MigrateBanner
        providerId={providerId}
        title={introCopy.title}
        subtitle={introCopy.subtitle}
      />
      <SecurityNote />
    </Shell>
  )
}
