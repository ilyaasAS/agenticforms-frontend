import { useState } from 'react'
import { emailWorkflowThemes } from './formData'

type WorkflowEmailModalProps = {
  onClose: () => void
  onDone: () => void
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 rounded-full transition ${
        checked ? 'bg-[#2563eb]' : 'bg-slate-300'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition ${
          checked ? 'translate-x-4' : ''
        }`}
      />
    </button>
  )
}

export function WorkflowEmailModal({ onClose, onDone }: WorkflowEmailModalProps) {
  const [tab, setTab] = useState<'recipients' | 'email'>('recipients')
  const [autoEmail, setAutoEmail] = useState(false)
  const [subject, setSubject] = useState('Thank you for your submission')
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [cc, setCc] = useState(false)
  const [bcc, setBcc] = useState(false)
  const [replyTo, setReplyTo] = useState('ilyaas.95.jv@gmail.com')
  const [style, setStyle] = useState<'formatted' | 'basic'>('formatted')
  const [themeId, setThemeId] = useState<(typeof emailWorkflowThemes)[number]['id']>('light')
  const [themeOpen, setThemeOpen] = useState(false)
  const [removeBranding, setRemoveBranding] = useState(false)
  const [refPickerOpen, setRefPickerOpen] = useState(false)

  const theme = emailWorkflowThemes.find((item) => item.id === themeId) ?? emailWorkflowThemes[0]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="relative flex items-center justify-center border-b border-slate-100 px-6 py-4">
          <div className="flex gap-1 rounded-xl bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setTab('recipients')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                tab === 'recipients'
                  ? 'bg-blue-50 text-[#2563eb]'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <UsersIcon />
              Bénéficiaires
            </button>
            <button
              type="button"
              onClick={() => setTab('email')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                tab === 'email' ? 'bg-blue-50 text-[#2563eb]' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <MailIcon />
              E-mail
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'recipients' ? (
            <div className="mx-auto max-w-xl space-y-5">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-semibold text-slate-800">
                    Envoyer à <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    Auto-courriel
                    <Toggle checked={autoEmail} onChange={setAutoEmail} label="Auto-courriel" />
                  </div>
                </div>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setRefPickerOpen((open) => !open)}
                    className="flex w-full items-center justify-between rounded-xl border border-[#2563eb] px-3 py-2.5 text-left text-sm text-slate-400"
                  >
                    Sélectionnez le champ e-mail...
                    <span>▾</span>
                  </button>
                  {refPickerOpen ? (
                    <div className="absolute left-0 right-0 top-full z-10 mt-2 flex overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                      <div className="flex w-12 flex-col items-center gap-3 border-r border-slate-100 bg-slate-50 py-3 text-slate-400">
                        <span>📄</span>
                        <span>🔗</span>
                        <span>∑</span>
                        <span>📅</span>
                        <span>👤</span>
                        <span>✎</span>
                      </div>
                      <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                          🔍
                        </div>
                        <p className="text-sm font-semibold text-slate-800">
                          Aucune référence trouvée pour le moment
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Essayez d’ajouter des champs à votre formulaire.
                        </p>
                      </div>
                    </div>
                  ) : null}
                </div>
                <button type="button" className="mt-2 text-sm font-medium text-[#2563eb]">
                  + Ajouter un autre
                </button>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-800">
                  Sujet <span className="text-rose-500">*</span>
                </label>
                <input
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-800">
                  Envoyer un e-mail depuis <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  <ConnectPill label="Se connecter à Gmail +" icon="G" />
                  <ConnectPill label="Connecter Outlook +" icon="O" />
                  <ConnectPill label="Connexion SMTP +" icon="@" />
                </div>
                <button type="button" className="mt-2 text-sm text-[#2563eb] underline underline-offset-2">
                  ou Vérifiez votre compte
                </button>
              </div>

              <div className="rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setAdvancedOpen((open) => !open)}
                  className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-slate-800"
                >
                  Avancé
                  <span className="text-slate-400">{advancedOpen ? '▴' : '▾'}</span>
                </button>
                {advancedOpen ? (
                  <div className="space-y-4 border-t border-slate-100 px-4 py-4">
                    <div>
                      <p className="mb-2 text-sm font-medium text-slate-700">Pièces jointes</p>
                      <button
                        type="button"
                        className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        + Ajouter une pièce jointe
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-700">CC</span>
                      <Toggle checked={cc} onChange={setCc} label="CC" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-700">BCC</span>
                      <Toggle checked={bcc} onChange={setBcc} label="BCC" />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Répondre à</label>
                      <input
                        value={replyTo}
                        onChange={(event) => setReplyTo(event.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-[1.2fr_0.8fr]">
              <div className="rounded-2xl bg-slate-100 p-6">
                <div className="mx-auto max-w-sm rounded-xl bg-white p-6 shadow-sm">
                  {!removeBranding ? (
                    <p className="mb-6 text-center text-lg font-bold text-slate-900">AgenticForms</p>
                  ) : null}
                  <div
                    className={`rounded-lg border border-slate-100 p-4 ${
                      style === 'basic' ? 'bg-white' : theme.preview
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900">Hi there</p>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      We&apos;ve received your submission and will be in touch shortly.
                    </p>
                  </div>
                  {!removeBranding ? (
                    <p className="mt-6 text-center text-xs text-[#2563eb] underline underline-offset-2">
                      Créez votre propre formulaire de remplissage
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-5">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Paramètres généraux
                </p>

                <div>
                  <p className="mb-2 text-sm font-medium text-slate-700">Style</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setStyle('formatted')}
                      className={`rounded-xl border px-3 py-3 text-left text-sm transition ${
                        style === 'formatted'
                          ? 'border-slate-900 bg-white'
                          : 'border-slate-200 text-slate-500'
                      }`}
                    >
                      <span className="mb-2 block text-base">☰</span>
                      Formaté
                    </button>
                    <button
                      type="button"
                      onClick={() => setStyle('basic')}
                      className={`rounded-xl border px-3 py-3 text-left text-sm transition ${
                        style === 'basic'
                          ? 'border-slate-900 bg-white'
                          : 'border-slate-200 text-slate-500'
                      }`}
                    >
                      <span className="mb-2 block text-base">□</span>
                      Basique
                    </button>
                  </div>
                </div>

                {style === 'formatted' ? (
                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-700">Thème</p>
                    <button
                      type="button"
                      onClick={() => setThemeOpen((open) => !open)}
                      className="mb-2 flex w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    >
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: theme.accent }}
                        />
                        Aa {theme.name}
                      </span>
                      <span>▾</span>
                    </button>
                    {themeOpen ? (
                      <div className="max-h-52 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-2">
                        {emailWorkflowThemes.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setThemeId(item.id)
                              setThemeOpen(false)
                            }}
                            className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm ${
                              themeId === item.id
                                ? 'border-[#2563eb] bg-blue-50'
                                : 'border-transparent hover:bg-slate-50'
                            }`}
                          >
                            <span>{item.name}</span>
                            <span
                              className="h-5 w-5 rounded-md"
                              style={{ backgroundColor: item.accent }}
                            />
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <div>
                  <p className="mb-1 text-sm font-medium text-slate-700">Contenu des e-mails</p>
                  <p className="text-xs text-slate-500">
                    Cliquez sur n’importe quelle partie du courriel pour la modifier
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-700">Supprimer la marque AgenticForms</span>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#2563eb] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      Pro
                    </span>
                    <Toggle
                      checked={removeBranding}
                      onChange={setRemoveBranding}
                      label="Supprimer la marque"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Aperçu
          </button>
          <button
            type="button"
            onClick={onDone}
            className="rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-900"
          >
            Fait
          </button>
        </div>
      </div>
    </div>
  )
}

function ConnectPill({ label, icon }: { label: string; icon: string }) {
  return (
    <button
      type="button"
      className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded bg-slate-100 text-[10px] font-bold">
        {icon}
      </span>
      {label}
    </button>
  )
}

function UsersIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M8.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.5 18c0-2.2 2.2-4 5-4h.4c.8.5 1.7.8 2.6.8s1.8-.3 2.6-.8h.4c2.8 0 5 1.8 5 4v1h-16v-1z" />
    </svg>
  )
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
      <rect x="4" y="6" width="16" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="m5 8 7 5 7-5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}
