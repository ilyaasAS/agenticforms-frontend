import { useState } from 'react'
import { IntegrationBrandIcon } from './integrationIcons'

type WorkflowDiscordModalProps = {
  onClose: () => void
  onDone: () => void
}

type Step = 'connect' | 'oauth' | 'config'

const demoServers = ['AgenticForms HQ', 'Support', 'Communauté']

export function WorkflowDiscordModal({ onClose, onDone }: WorkflowDiscordModalProps) {
  const [step, setStep] = useState<Step>('connect')
  const [server, setServer] = useState('')
  const [channel, setChannel] = useState('#général')
  const [message, setMessage] = useState('')
  const [includeSubmission, setIncludeSubmission] = useState(true)

  const canAuthorize = server.trim().length > 0
  const canDone = channel.trim().length > 0

  if (step === 'oauth') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a1b2e] p-4">
        <div className="w-full max-w-md overflow-hidden rounded-2xl bg-[#2b2d31] text-white shadow-2xl">
          <div className="px-6 pt-6">
            <div className="mb-4 flex items-center justify-center gap-3">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#ECB22E] text-sm font-bold text-slate-900">
                AF
              </span>
              <span className="text-slate-500">····</span>
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#5865F2]">
                <IntegrationBrandIcon id="discord" className="h-7 w-7" />
              </span>
            </div>

            <h2 className="text-center text-lg font-bold">
              AgenticForms{' '}
              <span className="ml-1 rounded bg-[#5865F2] px-1.5 py-0.5 text-[10px] font-bold uppercase">
                App
              </span>
            </h2>
            <p className="mt-1 text-center text-sm text-slate-300">
              veut accéder à ton compte Discord
            </p>
            <p className="mt-2 text-center text-xs text-slate-400">
              Connexion en tant que <span className="font-semibold text-white">vous</span>
            </p>

            <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Ceci autorisera le développeur d’AgenticForms à :
            </p>
            <ul className="mt-2 space-y-2 text-sm text-slate-200">
              <li>✓ Ajouter un bot à un serveur</li>
              <li>✓ Accéder à ton nom d’utilisateur, ton avatar et ta bannière</li>
              <li>✓ Créer des commandes</li>
              <li className="text-slate-500">✕ Faire une crise existentielle</li>
            </ul>

            <label className="mt-5 block text-sm font-semibold text-slate-200">
              Ajouter au serveur :
            </label>
            <select
              value={server}
              onChange={(event) => setServer(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-600 bg-[#1e1f22] px-3 py-2.5 text-sm text-white outline-none focus:border-[#5865F2]"
            >
              <option value="">Sélectionner un serveur</option>
              {demoServers.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-slate-400">
              Tu dois avoir la permission <span className="font-semibold text-white">Gérer le serveur</span>{' '}
              sur ce serveur.
            </p>
          </div>

          <div className="mt-6 flex gap-3 bg-[#1e1f22] px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg bg-slate-600 py-2.5 text-sm font-semibold text-white hover:bg-slate-500"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={!canAuthorize}
              onClick={() => setStep('config')}
              className={`flex-1 rounded-lg py-2.5 text-sm font-semibold text-white ${
                canAuthorize
                  ? 'bg-[#5865F2] hover:bg-[#4752c4]'
                  : 'cursor-not-allowed bg-slate-700 text-slate-400'
              }`}
            >
              Continuer
            </button>
          </div>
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
              <IntegrationBrandIcon id="discord" className="h-5 w-5" />
              <h2 className="text-base font-semibold text-slate-900">Envoyer un message Discord</h2>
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
              Connecté au serveur <span className="font-semibold">{server}</span>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                Canal <span className="text-rose-500">*</span>
              </label>
              <input
                value={channel}
                onChange={(event) => setChannel(event.target.value)}
                placeholder="#général"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                Message personnalisé
              </label>
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={4}
                placeholder="ex. Nouvelle soumission reçue"
                className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-slate-700">Inclure la soumission complète ?</span>
              <button
                type="button"
                role="switch"
                aria-checked={includeSubmission}
                onClick={() => setIncludeSubmission((value) => !value)}
                className={`relative h-5 w-9 rounded-full transition ${
                  includeSubmission ? 'bg-slate-900' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition ${
                    includeSubmission ? 'translate-x-4' : ''
                  }`}
                />
              </button>
            </div>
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
          <h2 className="text-base font-semibold text-slate-900">Connecter Discord</h2>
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
                <p className="text-xs font-bold text-slate-800">
                  Sélectionnez le <span className="text-[#5865F2]">serveur Discord</span>
                </p>
                <div className="mt-2 rounded-md border border-slate-100 bg-slate-50 p-2 text-[10px] text-slate-500">
                  Ajouter au serveur ▾
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <p className="text-xs font-bold text-slate-800">Autorisez l’envoi de messages</p>
                <div className="mt-2 rounded-md border border-slate-100 bg-slate-50 p-2 text-[10px] text-slate-500">
                  Voir les canaux · Envoyer des messages
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <p className="text-xs font-bold text-slate-800">
                  Recevez les messages sur <span className="text-[#5865F2]">Discord</span> !
                </p>
                <div className="mt-2 rounded-md border border-slate-100 bg-slate-50 p-2 text-[10px] text-slate-500">
                  Nom · E-mail · Option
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
            Se connecter à Discord
          </button>
        </div>
      </div>
    </div>
  )
}
