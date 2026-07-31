import { useState } from 'react'
import { IntegrationBrandIcon } from './integrationIcons'

type WorkflowSlackModalProps = {
  onClose: () => void
  onDone: () => void
}

type Step = 'connect' | 'workspace' | 'oauth' | 'config'

export function WorkflowSlackModal({ onClose, onDone }: WorkflowSlackModalProps) {
  const [step, setStep] = useState<Step>('connect')
  const [workspaceUrl, setWorkspaceUrl] = useState('')
  const [workspaceName, setWorkspaceName] = useState('Mon espace Slack')
  const [channel, setChannel] = useState('')
  const [message, setMessage] = useState('')
  const [includeSubmission, setIncludeSubmission] = useState(true)

  const canContinueWorkspace = workspaceUrl.trim().length > 0
  const canDone = channel.trim().length > 0

  if (step === 'workspace') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white p-6">
        <button
          type="button"
          onClick={() => setStep('connect')}
          className="absolute left-4 top-4 rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100"
        >
          ← Retour
        </button>

        <div className="w-full max-w-md text-center">
          <div className="mb-8 flex items-center justify-center gap-2">
            <IntegrationBrandIcon id="slack" className="h-8 w-8" />
            <span className="text-2xl font-bold tracking-tight text-slate-900">slack</span>
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            Se connecter à votre espace de travail
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Saisissez l’URL Slack de votre espace de travail.
          </p>

          <input
            value={workspaceUrl}
            onChange={(event) => setWorkspaceUrl(event.target.value)}
            placeholder="votre-espace-de-travail.slack.com"
            className="mt-6 w-full rounded-lg border border-slate-300 px-4 py-3 text-center text-sm outline-none focus:border-[#4A154B] focus:ring-2 focus:ring-[#4A154B]/20"
          />

          <button
            type="button"
            disabled={!canContinueWorkspace}
            onClick={() => {
              const name = workspaceUrl
                .replace(/\.slack\.com.*/i, '')
                .replace(/^https?:\/\//, '')
                .trim()
              setWorkspaceName(name || 'Mon espace Slack')
              setStep('oauth')
            }}
            className={`mt-4 w-full rounded-lg py-3 text-sm font-bold text-white transition ${
              canContinueWorkspace
                ? 'bg-[#4A154B] hover:bg-[#3b113c]'
                : 'cursor-not-allowed bg-slate-300'
            }`}
          >
            Continuer
          </button>

          <div className="mt-6 space-y-2 text-xs text-slate-500">
            <p>
              Vous ne connaissez pas l’URL de votre espace de travail ? Consultez l’article{' '}
              <span className="cursor-pointer text-[#1264a3] underline">
                Trouver vos espaces de travail
              </span>
              .
            </p>
            <p>
              Vous tentez de vous connecter à un{' '}
              <span className="cursor-pointer text-[#1264a3] underline">espace de travail GovSlack</span>{' '}
              ?
            </p>
            <p>
              Vous souhaitez plutôt créer un espace de travail ? Consultez l’article{' '}
              <span className="cursor-pointer text-[#1264a3] underline">Créer un espace de travail</span>
              .
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (step === 'oauth') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
        <div
          className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Connecter Slack</h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              aria-label="Fermer"
            >
              ✕
            </button>
          </div>

          <div className="px-5 py-5">
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="mb-4 flex items-center gap-3">
                <IntegrationBrandIcon id="slack" className="h-8 w-8" />
                <span className="rounded-md bg-amber-100 px-2 py-1 text-xs font-bold text-amber-800">
                  AgenticForms
                </span>
              </div>

              <p className="text-sm font-medium text-slate-800">
                Autoriser l’application « AgenticForms » à accéder à Slack
              </p>

              <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Espace de travail
              </label>
              <div className="mt-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800">
                {workspaceName}
              </div>

              <div className="mt-5 space-y-4 text-sm text-slate-700">
                <div>
                  <p className="font-semibold text-slate-900">
                    Informations qu’AgenticForms peut consulter
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600">
                    <li>Contenu et infos sur les canaux & conversations</li>
                    <li>Contenu et infos sur votre espace de travail</li>
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">
                    Actions qu’AgenticForms peut effectuer
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600">
                    <li>Effectuer des actions dans les canaux & conversations</li>
                  </ul>
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStep('workspace')}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => setStep('config')}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Autoriser
                </button>
              </div>
            </div>

            <p className="mt-4 flex items-start gap-2 text-xs text-slate-500">
              <span aria-hidden="true">🔒</span>
              AgenticForms applique des mesures de sécurité strictes pour protéger et chiffrer vos
              identifiants.
            </p>
          </div>

          <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-5 py-3">
            <button
              type="button"
              onClick={() => setStep('config')}
              className="rounded-xl bg-[#ECB22E] px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-[#d9a329]"
            >
              Se connecter à Slack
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
              <IntegrationBrandIcon id="slack" className="h-5 w-5" />
              <h2 className="text-base font-semibold text-slate-900">Envoyer un message Slack</h2>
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
              Connecté à <span className="font-semibold">{workspaceName}</span>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-800">
                Canal <span className="text-rose-500">*</span>
              </label>
              <input
                value={channel}
                onChange={(event) => setChannel(event.target.value)}
                placeholder="#general ou @utilisateur"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-800">
                Message personnalisé
              </label>
              <div className="relative">
                <textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="ex. Nouvelle soumission reçue"
                  rows={4}
                  className="w-full resize-none rounded-xl border border-slate-200 px-3 py-2.5 pr-12 text-sm outline-none focus:border-[#2563eb]"
                />
                <button
                  type="button"
                  className="absolute bottom-3 right-3 flex h-7 w-7 items-center justify-center rounded-md bg-[#2563eb] text-sm font-bold text-white"
                  aria-label="Insérer une variable"
                >
                  +
                </button>
              </div>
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
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Connecter Slack</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="px-5 py-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50">
            <IntegrationBrandIcon id="slack" className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">Envoyer des messages Slack</h3>
          <p className="mt-2 text-sm text-slate-500">
            Connectez votre espace de travail pour notifier une équipe ou un canal à chaque
            soumission.
          </p>
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={() => setStep('workspace')}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <IntegrationBrandIcon id="slack" className="h-4 w-4" />
            Se connecter à Slack
          </button>
        </div>
      </div>
    </div>
  )
}
