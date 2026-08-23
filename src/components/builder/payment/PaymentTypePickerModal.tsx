import { useEffect } from 'react'
import { Lock, X } from 'lucide-react'
import type { PaymentType } from './paymentTypes'

type PaymentTypeOption = {
  id: PaymentType
  title: string
  description: string
  icon: 'once' | 'subscription' | 'pwyw'
}

const OPTIONS: PaymentTypeOption[] = [
  {
    id: 'one_time',
    title: 'Une seule fois',
    description: 'Pour les produits, les services ou les biens numériques',
    icon: 'once',
  },
  {
    id: 'subscription',
    title: 'Abonnement',
    description: 'Vendre un abonnement ou une adhésion',
    icon: 'subscription',
  },
  {
    id: 'pay_what_you_want',
    title: 'Payez ce que vous voulez',
    description: 'Pour les dons et les pourboires, le client choisit le montant',
    icon: 'pwyw',
  },
]

function PaymentTypeIcon({ kind }: { kind: PaymentTypeOption['icon'] }) {
  if (kind === 'subscription') {
    return (
      <svg viewBox="0 0 24 24" className="h-7 w-7 text-emerald-600" fill="none" aria-hidden>
        <path
          d="M12 4a8 8 0 1 1-7.75 6.2"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M4 12V8.5h3.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="2.5" fill="currentColor" opacity="0.35" />
      </svg>
    )
  }
  if (kind === 'pwyw') {
    return (
      <svg viewBox="0 0 24 24" className="h-7 w-7 text-emerald-600" fill="none" aria-hidden>
        <path
          d="M8 14c1.2-2.2 3.2-3.5 5.5-3.5M14 10.5 16.5 8 19 10.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="9" cy="16" r="2" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="15" cy="18" r="2" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7 text-emerald-600" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 7.5v8M9.5 10h3.2a2 2 0 0 1 0 4H9.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

type PaymentTypePickerModalProps = {
  onClose: () => void
  onSelect: (type: PaymentType) => void
}

function LegacyComingSoonBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/90 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
      <Lock size={11} strokeWidth={2.25} aria-hidden />
      Bientôt
    </span>
  )
}

export function PaymentTypePickerModal({
  onClose,
  onSelect,
}: PaymentTypePickerModalProps) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/40 p-4">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Fermer" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-type-title"
        className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between px-6 pt-5 pb-2">
          <h2 id="payment-type-title" className="text-[17px] font-semibold text-zinc-900">
            Choisissez le type de paiement
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-gray-100 hover:text-zinc-700"
            aria-label="Fermer"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <div className="grid gap-4 px-6 pb-4 sm:grid-cols-3">
          {OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelect(option.id)}
              className="flex flex-col items-center rounded-xl border border-gray-200 px-4 py-6 text-center transition hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-50">
                <PaymentTypeIcon kind={option.icon} />
              </span>
              <span className="text-sm font-semibold text-zinc-900">{option.title}</span>
              <span className="mt-2 text-xs leading-relaxed text-slate-500">{option.description}</span>
            </button>
          ))}
        </div>

        <div className="border-t border-gray-100 px-6 py-3 text-center">
          <span
            className="inline-flex cursor-not-allowed items-center gap-2 text-xs text-slate-400"
            title="Bientôt disponible"
            aria-label="Ou ajoutez une page de paiement héritée — bientôt disponible"
          >
            <Lock size={13} strokeWidth={2} aria-hidden />
            Ou ajoutez une page de paiement héritée
            <LegacyComingSoonBadge />
          </span>
        </div>
      </div>
    </div>
  )
}
