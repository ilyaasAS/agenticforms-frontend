import { useEffect, useId, useState } from 'react'
import { ChevronLeft, Upload, X } from 'lucide-react'
import { ImagePickerModal } from '../cover/ImagePickerModal'
import { SafeCoverImage } from '../cover/SafeCoverImage'
import { SettingsReferenceField } from '../logic/SettingsReferenceField'
import { ReferenceTextareaField } from '../logic/ReferenceTextareaField'
import {
  BILLING_INTERVAL_OPTIONS,
  PAYMENT_CURRENCY_OPTIONS,
  defaultPaymentConfig,
  type PaymentConfig,
  type PaymentType,
  paymentTypeLabel,
} from './paymentTypes'

type PaymentProductModalProps = {
  paymentType: PaymentType
  /** Mode édition : préremplit et affiche « Fait ». */
  mode?: 'create' | 'edit'
  initialConfig?: PaymentConfig
  onBack?: () => void
  onClose: () => void
  onSubmit: (config: PaymentConfig) => void
}

type EditTab = 'product' | 'price'

export function PaymentProductModal({
  paymentType,
  mode = 'create',
  initialConfig,
  onBack,
  onClose,
  onSubmit,
}: PaymentProductModalProps) {
  const titleId = useId()
  const [draft, setDraft] = useState<PaymentConfig>(() =>
    initialConfig
      ? { ...initialConfig, paymentType }
      : defaultPaymentConfig(paymentType),
  )
  const [imagePickerOpen, setImagePickerOpen] = useState(false)
  const [editTab, setEditTab] = useState<EditTab>('product')
  const isEdit = mode === 'edit'
  const isSubscription = paymentType === 'subscription'
  const showProductPriceTab = isEdit && isSubscription

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function patch(partial: Partial<PaymentConfig>) {
    setDraft((current) => ({ ...current, ...partial }))
  }

  function commit() {
    const name = draft.productName.trim() || 'Produit'
    const amount =
      paymentType === 'pay_what_you_want'
        ? null
        : typeof draft.amount === 'number' && Number.isFinite(draft.amount)
          ? Math.max(0, draft.amount)
          : 10
    onSubmit({
      ...draft,
      paymentType,
      productName: name,
      productDescription: draft.productDescription.trim(),
      amount,
      collectEmails: paymentType === 'subscription' ? true : draft.collectEmails,
    })
  }

  /** One-time : prix sur le formulaire. Abonnement create : prix par défaut, onglet Prix en édition. */
  const showInlinePrice = paymentType === 'one_time'
  const showCurrencyOnly = paymentType === 'pay_what_you_want'
  const showProductFields = !showProductPriceTab || editTab === 'product'
  const showPriceFields = showProductPriceTab && editTab === 'price'

  return (
    <>
      <div className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-900/40 p-4 sm:items-center">
        <button type="button" className="absolute inset-0 cursor-default" aria-label="Fermer" onClick={onClose} />
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        >
          <div className="flex items-center gap-3 px-5 pt-4 pb-3">
            {!isEdit && onBack ? (
              <button
                type="button"
                onClick={onBack}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-zinc-600 hover:bg-gray-50"
                aria-label="Retour"
              >
                <ChevronLeft size={18} />
              </button>
            ) : null}
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-base font-bold text-zinc-900">
                {isEdit
                  ? editTab === 'price'
                    ? 'Prix'
                    : 'Modifier le produit'
                  : 'Que vendez-vous ?'}
              </h2>
              {!isEdit ? (
                <p className="text-xs text-slate-500">{paymentTypeLabel(paymentType)}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-lg p-1.5 text-zinc-400 hover:bg-gray-100 hover:text-zinc-700"
              aria-label="Fermer"
            >
              <X size={18} strokeWidth={2} />
            </button>
          </div>

          {showProductPriceTab ? (
            <div className="flex gap-1 border-b border-gray-100 px-5">
              <button
                type="button"
                onClick={() => setEditTab('product')}
                className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition ${
                  editTab === 'product'
                    ? 'border-[#006BFF] text-[#006BFF]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Modifier le produit
              </button>
              <button
                type="button"
                onClick={() => setEditTab('price')}
                className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition ${
                  editTab === 'price'
                    ? 'border-[#006BFF] text-[#006BFF]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Prix
              </button>
            </div>
          ) : null}

          {showProductFields ? (
            <div className="grid gap-6 px-5 py-5 sm:grid-cols-[1fr_220px]">
              <div className="space-y-4">
                <SettingsReferenceField
                  label="Nom du produit"
                  value={draft.productName}
                  onChange={(productName) => patch({ productName })}
                  placeholder="Event ticket, t-shirt, etc."
                  live
                />

                <ReferenceTextareaField
                  label={
                    <span className="mb-1.5 flex items-baseline gap-2 text-sm font-medium text-zinc-800">
                      Description
                      <span className="text-xs font-normal text-slate-400">Facultatif</span>
                    </span>
                  }
                  value={draft.productDescription}
                  onChange={(productDescription) => patch({ productDescription })}
                />

                {showInlinePrice ? (
                  <div>
                    <span className="mb-1.5 block text-sm font-medium text-zinc-800">Prix</span>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={draft.amount ?? 10}
                        onChange={(event) =>
                          patch({ amount: Number.parseFloat(event.target.value) || 0 })
                        }
                        className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-gray-400"
                      />
                      <select
                        value={draft.currency}
                        onChange={(event) => patch({ currency: event.target.value })}
                        className="w-28 shrink-0 rounded-lg border border-gray-200 px-2 py-2.5 text-sm text-zinc-900 outline-none focus:border-gray-400"
                      >
                        {PAYMENT_CURRENCY_OPTIONS.map((item) => (
                          <option key={item.code} value={item.code}>
                            {item.code}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : null}

                {showCurrencyOnly ? (
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-zinc-800">Devise</span>
                    <select
                      value={draft.currency}
                      onChange={(event) => patch({ currency: event.target.value })}
                      className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-gray-400"
                    >
                      {PAYMENT_CURRENCY_OPTIONS.map((item) => (
                        <option key={item.code} value={item.code}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
              </div>

              <div>
                <span className="mb-1.5 flex items-baseline gap-2 text-sm font-medium text-zinc-800">
                  Image
                  <span className="text-xs font-normal text-slate-400">Facultatif</span>
                </span>
                <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                  {draft.imageUrl ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setImagePickerOpen(true)}
                        className="group relative h-full w-full"
                        aria-label="Changer l'image"
                      >
                        <SafeCoverImage
                          src={draft.imageUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-slate-950/45 opacity-0 transition group-hover:opacity-100">
                          <span className="rounded-lg bg-white/95 px-3 py-1.5 text-sm font-semibold text-slate-800 shadow">
                            Changer l&apos;image
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => patch({ imageUrl: null })}
                        className="absolute top-2 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow hover:bg-white"
                        aria-label="Retirer l'image"
                      >
                        <X size={14} strokeWidth={2.5} />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setImagePickerOpen(true)}
                      className="flex h-full w-full flex-col items-center justify-center text-slate-500 transition hover:bg-gray-100/80"
                    >
                      <Upload size={22} className="mb-2 opacity-70" />
                      <span className="text-sm">Télécharger</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {showPriceFields ? (
            <div className="space-y-4 px-5 py-5">
              <div>
                <span className="mb-1.5 block text-sm font-medium text-zinc-800">Prix</span>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={draft.amount ?? 10}
                    onChange={(event) =>
                      patch({ amount: Number.parseFloat(event.target.value) || 0 })
                    }
                    className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-gray-400 sm:min-w-[140px]"
                  />
                  <select
                    value={draft.currency}
                    onChange={(event) => patch({ currency: event.target.value })}
                    className="w-28 shrink-0 rounded-lg border border-gray-200 px-2 py-2.5 text-sm text-zinc-900 outline-none focus:border-gray-400"
                  >
                    {PAYMENT_CURRENCY_OPTIONS.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.code}
                      </option>
                    ))}
                  </select>
                  <select
                    value={draft.billingInterval}
                    onChange={(event) =>
                      patch({
                        billingInterval: event.target.value as PaymentConfig['billingInterval'],
                      })
                    }
                    className="min-w-[120px] shrink-0 rounded-lg border border-gray-200 px-2 py-2.5 text-sm text-zinc-900 outline-none focus:border-gray-400"
                  >
                    {BILLING_INTERVAL_OPTIONS.map((item) => (
                      <option key={item.id} value={item.id}>
                        / {item.label.toLowerCase()}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  Facturé {BILLING_INTERVAL_OPTIONS.find((i) => i.id === draft.billingInterval)?.label.toLowerCase() ?? 'par mois'}
                </p>
              </div>
            </div>
          ) : null}

          <div className="flex justify-end border-t border-gray-100 bg-gray-50 px-5 py-3">
            <button
              type="button"
              onClick={commit}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-900"
            >
              {isEdit ? 'Fait' : '+ Ajouter une page de paiement'}
            </button>
          </div>
        </div>
      </div>

      <ImagePickerModal
        open={imagePickerOpen}
        onClose={() => setImagePickerOpen(false)}
        onSelect={(url) => {
          patch({ imageUrl: url })
          setImagePickerOpen(false)
        }}
        title="Image du produit"
      />
    </>
  )
}
