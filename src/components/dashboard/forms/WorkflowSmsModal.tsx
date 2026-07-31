import { useState } from 'react'
import { IntegrationBrandIcon } from './integrationIcons'

type WorkflowSmsModalProps = {
  onClose: () => void
  onDone: () => void
}

type Step = 'connect' | 'config'

export function WorkflowSmsModal({ onClose, onDone }: WorkflowSmsModalProps) {
  const [step, setStep] = useState<Step>('connect')
  const [accountSid, setAccountSid] = useState('')
  const [authToken, setAuthToken] = useState('')
  const [fromNumber, setFromNumber] = useState('')
  const [toNumber, setToNumber] = useState('')
  const [message, setMessage] = useState('')

  const canConnect = accountSid.trim().length > 0 && authToken.trim().length > 0
  const canDone =
    fromNumber.trim().length > 0 && toNumber.trim().length > 0 && message.trim().length > 0

  if (step === 'config') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" onClick={onClose}>
        <div
          className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <IntegrationBrandIcon id="twilio" className="h-5 w-5" />
              <h2 className="text-base font-semibold text-slate-900">Envoyer un SMS</h2>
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
              Compte Twilio connecté
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                Numéro expéditeur <span className="text-rose-500">*</span>
              </label>
              <input
                value={fromNumber}
                onChange={(event) => setFromNumber(event.target.value)}
                placeholder="+33 6 00 00 00 00"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                Destinataire <span className="text-rose-500">*</span>
              </label>
              <input
                value={toNumber}
                onChange={(event) => setToNumber(event.target.value)}
                placeholder="+33 6 12 34 56 78 ou @ pour une réponse"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                Message <span className="text-rose-500">*</span>
              </label>
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={4}
                placeholder="Saisissez le SMS… utilisez @ pour référencer des entrées"
                className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
              />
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
        <div className="flex items-center justify-between px-5 pt-5">
          <h2 className="text-base font-semibold text-slate-900">Connecter Twilio</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4 px-5 py-5">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
              Account SID Twilio <span className="text-rose-500">*</span>
            </label>
            <input
              value={accountSid}
              onChange={(event) => setAccountSid(event.target.value)}
              placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
              Auth token Twilio <span className="text-rose-500">*</span>
            </label>
            <input
              type="password"
              value={authToken}
              onChange={(event) => setAuthToken(event.target.value)}
              placeholder="••••••••••••••••••••••••••••••••"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
            />
          </div>

          <p className="text-sm text-slate-500">
            En savoir plus sur les{' '}
            <a
              href="https://www.twilio.com/docs/iam/api-keys"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-slate-700"
            >
              clés API Twilio
            </a>
            .
          </p>

          <p className="flex items-start gap-2 text-xs text-slate-500">
            <span aria-hidden="true">🔒</span>
            AgenticForms applique des mesures de sécurité strictes pour protéger et chiffrer vos
            identifiants. Lisez notre engagement en matière de{' '}
            <span className="underline">sécurité des données</span>.
          </p>
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-5 py-3">
          <button
            type="button"
            disabled={!canConnect}
            onClick={() => setStep('config')}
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
    </div>
  )
}
