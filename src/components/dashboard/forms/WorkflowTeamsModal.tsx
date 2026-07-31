import { useState } from 'react'
import { IntegrationBrandIcon } from './integrationIcons'

type WorkflowTeamsModalProps = {
  onClose: () => void
  onDone: () => void
}

type Step = 'connect' | 'oauth' | 'config'
type MessageMode = 'all' | 'custom'

export function WorkflowTeamsModal({ onClose, onDone }: WorkflowTeamsModalProps) {
  const [step, setStep] = useState<Step>('connect')
  const [team, setTeam] = useState('AgenticForms')
  const [channel, setChannel] = useState('Général')
  const [mode, setMode] = useState<MessageMode>('all')
  const [message, setMessage] = useState('')

  const canDone = team.trim().length > 0 && channel.trim().length > 0 && (mode === 'all' || message.trim())

  if (step === 'oauth') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#f2f2f2] p-4">
        <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-lg">
          <div className="mb-6 flex items-center gap-2">
            <svg viewBox="0 0 23 23" className="h-6 w-6" aria-hidden="true">
              <path fill="#f25022" d="M1 1h10v10H1z" />
              <path fill="#00a4ef" d="M12 1h10v10H12z" />
              <path fill="#7fba00" d="M1 12h10v10H1z" />
              <path fill="#ffb900" d="M12 12h10v10H12z" />
            </svg>
            <span className="text-xl font-semibold text-slate-800">Microsoft</span>
          </div>

          <p className="text-sm text-slate-600">ilyaas@agenticforms.com</p>
          <h1 className="mt-4 text-2xl font-semibold text-slate-900">
            Approbation administrateur requise
          </h1>

          <div className="mt-5 flex items-center gap-3 rounded-lg border border-slate-200 p-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-slate-900 text-sm font-bold text-[#ECB22E]">
              AF
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">AgenticForms</p>
              <p className="text-xs text-slate-500">non vérifié</p>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600">
            AgenticForms a besoin d’une autorisation pour accéder aux ressources de votre
            organisation. Demandez à un administrateur d’accorder cette autorisation avant
            d’utiliser l’application.
          </p>

          <button
            type="button"
            onClick={() => setStep('config')}
            className="mt-6 w-full rounded-md border border-[#2563eb] bg-blue-50 px-4 py-3 text-left text-sm font-semibold text-[#2563eb] hover:bg-blue-100"
          >
            Vous possédez un compte administrateur ? Connectez-vous avec ce compte
          </button>

          <button
            type="button"
            onClick={onClose}
            className="mt-3 w-full text-left text-sm text-[#2563eb] hover:underline"
          >
            Revenir à l’application sans donner son accord
          </button>
        </div>
      </div>
    )
  }

  if (step === 'config') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" onClick={onClose}>
        <div
          className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <IntegrationBrandIcon id="teams" className="h-5 w-5" />
              <h2 className="text-base font-semibold text-slate-900">Microsoft Teams</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              aria-label="Fermer"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              Compte Microsoft connecté
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                Équipe <span className="text-rose-500">*</span>
              </label>
              <input
                value={team}
                onChange={(event) => setTeam(event.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                Canal <span className="text-rose-500">*</span>
              </label>
              <input
                value={channel}
                onChange={(event) => setChannel(event.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
              />
            </div>

            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setMode('all')}
                className={`rounded-md px-3 py-1.5 text-sm font-semibold ${
                  mode === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                Tous les champs
              </button>
              <button
                type="button"
                onClick={() => setMode('custom')}
                className={`rounded-md px-3 py-1.5 text-sm font-semibold ${
                  mode === 'custom' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                Message personnalisé
              </button>
            </div>

            {mode === 'all' ? (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
                Tous les champs seront envoyés à Microsoft Teams dans un message bien formaté.
              </p>
            ) : (
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={4}
                placeholder="Saisissez votre message…"
                className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
              />
            )}
          </div>

          <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-5 py-3">
            <button
              type="button"
              disabled={!canDone}
              onClick={onDone}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white ${
                canDone ? 'bg-slate-800 hover:bg-slate-900' : 'cursor-not-allowed bg-slate-300'
              }`}
            >
              Fait
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" onClick={onClose}>
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-5">
          <h2 className="text-base font-semibold text-slate-900">Connecter Microsoft Teams</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <p className="text-xs font-bold text-orange-500">1. Connectez votre compte Microsoft</p>
                <div className="mt-2 rounded-md border border-slate-100 bg-slate-50 p-2 text-[10px] text-slate-500">
                  Autoriser · Profil · Envoyer des messages
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <p className="text-xs font-bold text-orange-500">2. Choisissez un canal dans votre équipe</p>
                <div className="mt-2 space-y-1 rounded-md border border-slate-100 bg-slate-50 p-2 text-[10px] text-slate-600">
                  <p>Équipe · Canal</p>
                  <p className="text-emerald-600">Tous les champs seront envoyés</p>
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <p className="text-xs font-bold text-orange-500">3. Recevez les nouveaux messages</p>
                <div className="mt-2 rounded-md border border-slate-100 bg-slate-50 p-2 text-[10px] text-slate-500">
                  Carte Teams · e-mail · résumé
                </div>
              </div>
            </div>
            <p className="mt-3 text-center text-xs font-semibold text-slate-400">AgenticForms</p>
          </div>

          <p className="mt-4 flex items-start gap-2 text-xs text-slate-500">
            <span aria-hidden="true">🔒</span>
            AgenticForms applique des mesures de sécurité strictes pour protéger et chiffrer vos
            identifiants. Lisez notre engagement en matière de{' '}
            <span className="underline">sécurité des données</span>.
          </p>
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={() => setStep('oauth')}
            className="rounded-xl bg-[#ECB22E] px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-[#d9a329]"
          >
            Se connecter à Microsoft Teams
          </button>
        </div>
      </div>
    </div>
  )
}
