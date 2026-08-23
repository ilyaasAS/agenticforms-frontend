import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, HelpCircle, Info, Lock, Mail } from 'lucide-react'
import {
  DEFAULT_EMAIL_LOGIN_BUTTON_TEXT,
  DEFAULT_EMAIL_LOGIN_TITLE,
  DEFAULT_LOGIN_CONFIG,
  DEFAULT_PASSWORD_LOGIN_BUTTON_TEXT,
  DEFAULT_PASSWORD_LOGIN_TITLE,
  isGenericLoginTitle,
  loginMethodEnabled,
  type LoginConfig,
  type LoginMethod,
  type LoginVerificationType,
} from './loginTypes'
import { LoginPasswordModal } from './LoginPasswordModal'

type LoginSettingsPanelProps = {
  config: LoginConfig
  formId: number
  workspaceId: number | null
  onChange: (patch: Partial<LoginConfig>) => void
  onPasswordConfigured?: () => void
}

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
  hint?: string
}) {
  return (
    <label className="flex items-start justify-between gap-3 py-2">
      <span className="flex items-center gap-1 text-sm font-medium text-slate-800">
        {label}
        {hint ? (
          <span className="inline-flex text-slate-400" title={hint}>
            <HelpCircle size={13} aria-label={hint} />
          </span>
        ) : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition ${
          checked ? 'bg-[#006BFF]' : 'bg-slate-200'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
            checked ? 'left-[22px]' : 'left-0.5'
          }`}
        />
      </button>
    </label>
  )
}

function Section({
  title,
  open,
  onToggle,
  children,
}: {
  title: string
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  return (
    <section className="border-b border-slate-100">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between py-3 text-left"
      >
        <span className="text-sm font-semibold text-slate-900">{title}</span>
        <ChevronDown size={16} className={`text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? <div className="space-y-3 pb-4">{children}</div> : null}
    </section>
  )
}

function MethodTag({
  method,
  active,
  onToggle,
}: {
  method: LoginMethod
  active: boolean
  onToggle: () => void
}) {
  const label = method === 'google' ? 'Google' : 'E-mail'
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
        active
          ? 'border-blue-200 bg-blue-50 text-blue-700'
          : 'border-slate-200 bg-white text-slate-500'
      }`}
    >
      {method === 'google' ? (
        <span className="text-[10px] font-bold text-[#4285F4]">G</span>
      ) : (
        <Mail size={12} />
      )}
      {label}
    </button>
  )
}

export function LoginSettingsPanel({
  config,
  formId,
  workspaceId,
  onChange,
  onPasswordConfigured,
}: LoginSettingsPanelProps) {
  const [openBasics, setOpenBasics] = useState(true)
  const [openLimits, setOpenLimits] = useState(false)
  const [openIntegration, setOpenIntegration] = useState(false)
  const [openMessaging, setOpenMessaging] = useState(false)
  const [domainInput, setDomainInput] = useState('')
  const [passwordModalOpen, setPasswordModalOpen] = useState(false)

  const isPasswordMode = config.verificationType === 'password'

  function setVerificationType(type: LoginVerificationType) {
    if (type === config.verificationType) return
    const titleIsGeneric = isGenericLoginTitle(config.title)
    const buttonIsGeneric =
      !config.buttonText.trim() ||
      config.buttonText === DEFAULT_EMAIL_LOGIN_BUTTON_TEXT ||
      config.buttonText === DEFAULT_PASSWORD_LOGIN_BUTTON_TEXT ||
      config.buttonText === DEFAULT_LOGIN_CONFIG.buttonText

    if (type === 'password') {
      onChange({
        verificationType: 'password',
        ...(buttonIsGeneric ? { buttonText: DEFAULT_PASSWORD_LOGIN_BUTTON_TEXT } : {}),
        ...(titleIsGeneric ? { title: DEFAULT_PASSWORD_LOGIN_TITLE } : {}),
      })
      return
    }

    onChange({
      verificationType: 'email',
      ...(buttonIsGeneric ? { buttonText: DEFAULT_EMAIL_LOGIN_BUTTON_TEXT } : {}),
      ...(titleIsGeneric ? { title: DEFAULT_EMAIL_LOGIN_TITLE } : {}),
    })
  }

  function toggleMethod(method: LoginMethod) {
    const current = config.methods
    const next = loginMethodEnabled(config, method)
      ? current.filter((item) => item !== method)
      : [...current, method]
    onChange({ methods: next.length > 0 ? next : ['email'] })
  }

  function addDomain() {
    const value = domainInput.trim().toLowerCase().replace(/^@/, '')
    if (!value || config.allowedDomains.includes(value)) return
    onChange({ allowedDomains: [...config.allowedDomains, value] })
    setDomainInput('')
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto px-4 pb-6 pt-2">
      {passwordModalOpen && workspaceId != null ? (
        <LoginPasswordModal
          workspaceId={workspaceId}
          formId={formId}
          onCancel={() => setPasswordModalOpen(false)}
          onSaved={() => {
            setPasswordModalOpen(false)
            onChange({ passwordConfigured: true })
            onPasswordConfigured?.()
          }}
        />
      ) : null}

      <div className="mb-4">
        <h2 className="flex items-center gap-1 text-sm font-semibold text-slate-900">
          Paramètres de connexion
          <HelpCircle size={14} className="text-slate-400" />
        </h2>
        <p className="mt-3 text-xs font-medium text-slate-600">Type de vérification</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(['email', 'password'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setVerificationType(type)}
              className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                config.verificationType === type
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              {type === 'email' ? 'E-mail' : 'Mot de passe'}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          {isPasswordMode
            ? 'Les utilisateurs devront saisir un mot de passe pour accéder au formulaire.'
            : 'Les utilisateurs seront invités à vérifier leur adresse électronique. Cette page sera ignorée si l’utilisateur est déjà connecté.'}
        </p>
      </div>

      {isPasswordMode ? (
        <div className="mb-4 space-y-3">
          {!config.passwordConfigured ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Définissez un mot de passe avant de publier le formulaire.
            </p>
          ) : (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              Mot de passe configuré. Vous pouvez le modifier à tout moment.
            </p>
          )}
          <button
            type="button"
            onClick={() => setPasswordModalOpen(true)}
            disabled={workspaceId == null}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 hover:border-slate-300 disabled:opacity-50"
          >
            <Lock size={16} />
            {config.passwordConfigured ? 'Modifier le mot de passe' : 'Définir le mot de passe'}
          </button>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">Texte du bouton</span>
            <input
              value={config.buttonText}
              onChange={(event) => onChange({ buttonText: event.target.value })}
              placeholder={DEFAULT_PASSWORD_LOGIN_BUTTON_TEXT}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
            />
          </label>
        </div>
      ) : (
        <>
          <Section title="Bases" open={openBasics} onToggle={() => setOpenBasics((v) => !v)}>
            <div>
              <p className="mb-2 text-xs font-medium text-slate-600">Méthodes de connexion</p>
              <div className="flex flex-wrap gap-2">
                <MethodTag
                  method="email"
                  active={loginMethodEnabled(config, 'email')}
                  onToggle={() => toggleMethod('email')}
                />
                <MethodTag
                  method="google"
                  active={loginMethodEnabled(config, 'google')}
                  onToggle={() => toggleMethod('google')}
                />
              </div>
            </div>
            <Toggle
              label="Possibilité de modifier les réponses existantes"
              checked={config.allowEditResponses}
              onChange={(value) => onChange({ allowEditResponses: value })}
            />
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">Texte du bouton</span>
              <input
                value={config.buttonText}
                onChange={(event) => onChange({ buttonText: event.target.value })}
                placeholder={DEFAULT_LOGIN_CONFIG.buttonText}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
              />
            </label>
          </Section>

          <Section title="Limiter les soumissions" open={openLimits} onToggle={() => setOpenLimits((v) => !v)}>
            <Toggle
              label="Restreindre les domaines"
              hint="Autoriser uniquement certains domaines e-mail."
              checked={config.restrictDomains}
              onChange={(value) => onChange({ restrictDomains: value })}
            />
            {config.restrictDomains ? (
              <div className="space-y-2">
                {config.allowedDomains.length === 0 ? (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    Ajoutez au moins un domaine (ex. gmail.com), puis publiez le formulaire.
                  </p>
                ) : null}
                <div className="flex gap-2">
                  <input
                    value={domainInput}
                    onChange={(event) => setDomainInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        addDomain()
                      }
                    }}
                    placeholder="gmail.com"
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none"
                  />
                  <button
                    type="button"
                    onClick={addDomain}
                    disabled={!domainInput.trim()}
                    className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-slate-300 disabled:opacity-50"
                  >
                    Ajouter
                  </button>
                </div>
                <p className="text-xs text-slate-500">Entrée ou « Ajouter » — sans @ ni www.</p>
                {config.allowedDomains.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {config.allowedDomains.map((domain) => (
                      <button
                        key={domain}
                        type="button"
                        onClick={() =>
                          onChange({
                            allowedDomains: config.allowedDomains.filter((item) => item !== domain),
                          })
                        }
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600"
                      >
                        {domain} ×
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
            <Toggle
              label="Limite d'une soumission"
              hint="Empêche plusieurs réponses par e-mail vérifié."
              checked={config.singleSubmissionLimit}
              onChange={(value) => onChange({ singleSubmissionLimit: value })}
            />
            {config.singleSubmissionLimit ? (
              <>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs text-emerald-900">
                  Les utilisateurs ne pourront pas soumettre plusieurs réponses.
                </div>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-slate-600">Titre</span>
                  <input
                    value={config.limitTitle}
                    onChange={(event) => onChange({ limitTitle: event.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-slate-600">Sous-titre</span>
                  <input
                    value={config.limitSubtitle}
                    onChange={(event) => onChange({ limitSubtitle: event.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none"
                  />
                </label>
              </>
            ) : null}
          </Section>

          <Section title="Intégration" open={openIntegration} onToggle={() => setOpenIntegration((v) => !v)}>
            <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-3 text-sm text-blue-900">
              <div className="mb-2 flex items-start gap-2">
                <Info size={16} className="mt-0.5 shrink-0" />
                <p>Aucune base de données connectée</p>
              </div>
              <Link
                to={`/dashboard/forms/${formId}/integrate`}
                className="text-sm font-medium text-[#006BFF] hover:underline"
              >
                Connectez une intégration de base de données pour vérifier l&apos;existence d&apos;un
                utilisateur et récupérer ses informations.
              </Link>
            </div>
          </Section>

          <Section
            title="Paramètres de messagerie"
            open={openMessaging}
            onToggle={() => setOpenMessaging((v) => !v)}
          >
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Objet du courriel (facultatif)
              </span>
              <input
                value={config.emailSubject}
                onChange={(event) => onChange({ emailSubject: event.target.value })}
                placeholder="Your security code"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none"
              />
            </label>
          </Section>
        </>
      )}
    </div>
  )
}
