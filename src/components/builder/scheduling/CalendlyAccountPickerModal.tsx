import { useState } from 'react'
import { createPortal } from 'react-dom'

type CalendlyAccountPickerModalProps = {
  email?: string | null
  onContinue: () => void
  onConnectNew: () => void
  onClose: () => void
}

function accountLabel(email?: string | null) {
  if (email?.trim()) return `${email.trim()} — Calendly`
  return 'Compte Calendly'
}

export function CalendlyAccountPickerModal({
  email,
  onContinue,
  onConnectNew,
  onClose,
}: CalendlyAccountPickerModalProps) {
  const [choice, setChoice] = useState<'current' | 'new'>('current')

  function submit() {
    if (choice === 'new') onConnectNew()
    else onContinue()
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/25 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="w-full max-w-[420px] rounded-2xl bg-white px-7 py-7 shadow-[0_8px_40px_rgba(15,23,42,0.16)]"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="calendly-account-title"
      >
        <div className="mb-5 flex items-start gap-3">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-[12px] font-bold text-white">
            ✓
          </span>
          <div>
            <h2 id="calendly-account-title" className="text-lg font-semibold text-slate-900">
              Vous êtes déjà connecté à Calendly
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
              Choisissez un compte, ou connectez-en un nouveau.
            </p>
          </div>
        </div>

        <select
          value={choice}
          onChange={(event) => setChoice(event.target.value as 'current' | 'new')}
          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#006BFF]"
        >
          <option value="current">{accountLabel(email)}</option>
          <option value="new">+ Connecter un nouveau compte</option>
        </select>

        <button
          type="button"
          onClick={submit}
          className="mt-5 w-full rounded-lg bg-[#006BFF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0056d6]"
        >
          Continuer
        </button>
      </div>
    </div>,
    document.body,
  )
}
