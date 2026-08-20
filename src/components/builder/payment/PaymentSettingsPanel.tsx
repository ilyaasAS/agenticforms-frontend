import { useEffect, useState, type ReactNode } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  CreditCard,
  Palette,
  Pencil,
  Settings2,
  X,
} from 'lucide-react'
import { SettingsReferenceField } from '../logic/SettingsReferenceField'
import { SafeCoverImage } from '../cover/SafeCoverImage'
import { EditTestimonialModal } from './EditTestimonialModal'
import {
  DEFAULT_FREE_TRIAL_DAYS,
  DEFAULT_WARNING_TEXT,
  PAYMENT_METHOD_OPTIONS,
  paymentMethodOptionsForCurrency,
  formatPaymentAmount,
  paymentTypeHint,
  paymentTypeLabel,
  resolveButtonPlaceholder,
  type PaymentConfig,
  type PaymentMethodId,
  type PaymentType,
} from './paymentTypes'

type PaymentSettingsPanelProps = {
  config: PaymentConfig
  onChange: (patch: Partial<PaymentConfig>) => void
  onEditProduct: () => void
  onConnectStripe?: () => void
  onDisconnectStripe?: () => void
  stripeConnected?: boolean
  stripeEmail?: string | null
  onGoToEnding?: () => void
}

function Toggle({
  checked,
  onChange,
  label,
  hint,
  subtext,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
  hint?: string
  subtext?: string
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="flex items-center gap-1 text-sm font-medium text-slate-800">
            {label}
            {hint ? (
              <span className="inline-flex text-slate-400" title={hint}>
                <CircleHelp size={13} aria-label={hint} />
              </span>
            ) : null}
          </span>
          {subtext ? <p className="mt-0.5 text-xs text-slate-500">{subtext}</p> : null}
        </div>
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
      </div>
    </div>
  )
}

function Section({
  title,
  icon,
  open,
  onToggle,
  children,
}: {
  title: string
  icon: ReactNode
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  return (
    <section className="border-b border-slate-100">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-2 py-3 text-left"
      >
        <span className="text-slate-500">{icon}</span>
        <span className="min-w-0 flex-1 text-sm font-semibold text-slate-900">{title}</span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open ? <div className="space-y-3 pb-4">{children}</div> : null}
    </section>
  )
}

function PaymentTypeIcon({ type }: { type: PaymentType }) {
  if (type === 'subscription') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 text-emerald-600" fill="none" aria-hidden>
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
      </svg>
    )
  }
  if (type === 'pay_what_you_want') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 text-emerald-600" fill="none" aria-hidden>
        <circle cx="9" cy="16" r="2" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="15" cy="18" r="2" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    )
  }
  return (
    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-700">
      $
    </span>
  )
}

export function PaymentSettingsPanel({
  config,
  onChange,
  onEditProduct,
  onConnectStripe,
  onDisconnectStripe,
  stripeConnected = false,
  stripeEmail = null,
  onGoToEnding,
}: PaymentSettingsPanelProps) {
  const [open, setOpen] = useState({
    general: true,
    payment: true,
    appearance: false,
    after: false,
  })
  const [typeMenuOpen, setTypeMenuOpen] = useState(false)
  const [methodsOpen, setMethodsOpen] = useState(false)
  const [testimonialOpen, setTestimonialOpen] = useState(false)
  const isSubscription = config.paymentType === 'subscription'
  const isPwyw = config.paymentType === 'pay_what_you_want'
  const priceLabel = formatPaymentAmount(config)
  const buttonPlaceholder = resolveButtonPlaceholder(config)

  useEffect(() => {
    if (!typeMenuOpen && !methodsOpen) return
    function onDoc(event: MouseEvent) {
      const target = event.target as HTMLElement | null
      if (!target?.closest('[data-payment-type-menu]') && !target?.closest('[data-payment-methods]')) {
        setTypeMenuOpen(false)
        setMethodsOpen(false)
      }
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [typeMenuOpen, methodsOpen])

  function toggleMethod(id: PaymentMethodId) {
    const has = config.paymentMethods.includes(id)
    if (has && config.paymentMethods.length === 1) return
    const next = has
      ? config.paymentMethods.filter((item) => item !== id)
      : [...config.paymentMethods, id]
    onChange({ paymentMethods: next })
  }

  const currencyMethods = paymentMethodOptionsForCurrency(config.currency)
  const availableMethods = currencyMethods.filter(
    (item) => !config.paymentMethods.includes(item.id),
  )

  useEffect(() => {
    const allowed = new Set(currencyMethods.map((item) => item.id))
    const next = config.paymentMethods.filter((id) => allowed.has(id))
    if (next.length === 0) {
      if (config.paymentMethods.length !== 1 || config.paymentMethods[0] !== 'card') {
        onChange({ paymentMethods: ['card'] })
      }
      return
    }
    if (next.length !== config.paymentMethods.length) {
      onChange({ paymentMethods: next })
    }
  }, [config.currency]) // eslint-disable-line react-hooks/exhaustive-deps — prune when devise change

  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-50">
      <div className="border-b border-slate-200 bg-white px-4 py-3">
        <p className="text-sm font-semibold text-slate-900">Paramètres de paiement</p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4">
        <Section
          title="Général"
          icon={<Settings2 size={15} />}
          open={open.general}
          onToggle={() => setOpen((c) => ({ ...c, general: !c.general }))}
        >
          <div data-payment-type-menu className="relative">
            <p className="mb-1.5 text-sm font-medium text-slate-800">Type de paiement</p>
            <button
              type="button"
              onClick={() => setTypeMenuOpen((v) => !v)}
              className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left text-sm"
            >
              <PaymentTypeIcon type={config.paymentType} />
              <span className="min-w-0 flex-1 font-medium text-slate-900">
                {paymentTypeLabel(config.paymentType)}
              </span>
              <ChevronDown size={16} className="text-slate-400" />
            </button>
            <p className="mt-1 text-xs text-slate-500">{paymentTypeHint(config.paymentType)}</p>
            {typeMenuOpen ? (
              <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                {(['one_time', 'subscription', 'pay_what_you_want'] as PaymentType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      onChange({
                        paymentType: type,
                        amount: type === 'pay_what_you_want' ? null : config.amount ?? 10,
                        collectEmails: type === 'subscription' ? true : config.collectEmails,
                        includeFreeTrial:
                          type === 'subscription' ? config.includeFreeTrial : false,
                        billingInterval: config.billingInterval || 'month',
                        suggestPresetAmount:
                          type === 'pay_what_you_want' ? true : config.suggestPresetAmount,
                        defineLimits: type === 'pay_what_you_want' ? true : config.defineLimits,
                        allowDiscountCodes:
                          type === 'pay_what_you_want' ? false : config.allowDiscountCodes,
                      })
                      setTypeMenuOpen(false)
                    }}
                    className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-slate-50 ${
                      config.paymentType === type ? 'bg-slate-50' : ''
                    }`}
                  >
                    <PaymentTypeIcon type={type} />
                    <span className="font-medium text-slate-800">{paymentTypeLabel(type)}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-800">Produit</p>
            <button
              type="button"
              onClick={onEditProduct}
              className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5 text-left hover:bg-slate-50"
            >
              <span className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                {config.imageUrl ? (
                  <SafeCoverImage src={config.imageUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-slate-400">
                    <CreditCard size={18} />
                  </span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-900">
                  {config.productName.trim() || (isPwyw ? 'Votre produit ici' : 'Produit')}
                </span>
                <span className="block truncate text-xs text-slate-500">
                  {config.productDescription.trim() ||
                    (isPwyw ? 'Description vide' : priceLabel || 'Sans description')}
                </span>
              </span>
              <ChevronRight size={16} className="shrink-0 text-slate-400" />
            </button>
          </div>

          <SettingsReferenceField
            label="Titre"
            value={config.checkoutTitle}
            onChange={(checkoutTitle) => onChange({ checkoutTitle })}
            live
          />

          {isPwyw ? (
            <>
              <div className="space-y-2">
                <Toggle
                  checked={config.suggestPresetAmount}
                  onChange={(suggestPresetAmount) => onChange({ suggestPresetAmount })}
                  label="Suggérer un montant prédéfini"
                />
                {config.suggestPresetAmount ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={config.presetAmount}
                      onChange={(event) =>
                        onChange({
                          presetAmount: Number.parseFloat(event.target.value) || 0,
                        })
                      }
                      className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                    />
                    <span className="shrink-0 text-sm font-medium text-slate-600">
                      {config.currency}
                    </span>
                  </div>
                ) : null}
              </div>
              <div className="space-y-2">
                <Toggle
                  checked={config.defineLimits}
                  onChange={(defineLimits) => onChange({ defineLimits })}
                  label="Définir des limites"
                  subtext="Montant minimum et maximum"
                />
                {config.defineLimits ? (
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-slate-600">Min</span>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={config.minAmount}
                        onChange={(event) =>
                          onChange({
                            minAmount: Number.parseFloat(event.target.value) || 0,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-slate-600">Max</span>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={config.maxAmount}
                        onChange={(event) =>
                          onChange({
                            maxAmount: Number.parseFloat(event.target.value) || 0,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                      />
                    </label>
                  </div>
                ) : null}
              </div>
            </>
          ) : null}

          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-800">Connexion Stripe</p>
            {stripeConnected ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
                  <CheckCircle2 size={16} className="shrink-0" aria-hidden />
                  <span className="min-w-0 truncate">
                    {stripeEmail?.trim() || 'Compte Stripe connecté'}
                  </span>
                </div>
                {onDisconnectStripe ? (
                  <button
                    type="button"
                    onClick={onDisconnectStripe}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 hover:underline"
                  >
                    Déconnecter
                  </button>
                ) : null}
              </div>
            ) : (
              <button
                type="button"
                onClick={onConnectStripe}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-sm text-slate-500 hover:border-slate-300"
              >
                Pas encore connecté — cliquer pour connecter
              </button>
            )}
          </div>
        </Section>

        <Section
          title="Paiement"
          icon={<Pencil size={15} />}
          open={open.payment}
          onToggle={() => setOpen((c) => ({ ...c, payment: !c.payment }))}
        >
          {!isPwyw ? (
            <div className="space-y-1">
              <Toggle
                checked={config.allowDiscountCodes}
                onChange={(allowDiscountCodes) => onChange({ allowDiscountCodes })}
                label="Autoriser les codes de réduction"
                hint="Permet aux acheteurs de saisir un code promo Stripe."
              />
              {config.allowDiscountCodes ? (
                <a
                  href="https://dashboard.stripe.com/test/coupons"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-1 text-xs font-medium text-[#006BFF] hover:underline"
                >
                  Gérez les codes de réduction dans Stripe
                </a>
              ) : null}
            </div>
          ) : null}
          {isSubscription ? (
            <div className="space-y-2">
              <Toggle
                checked={config.includeFreeTrial}
                onChange={(includeFreeTrial) =>
                  onChange({
                    includeFreeTrial,
                    freeTrialDays: config.freeTrialDays || DEFAULT_FREE_TRIAL_DAYS,
                  })
                }
                label="Inclure l'essai gratuit"
              />
              {config.includeFreeTrial ? (
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <SettingsReferenceField
                      label=""
                      value={config.freeTrialDays || DEFAULT_FREE_TRIAL_DAYS}
                      onChange={(freeTrialDays) => onChange({ freeTrialDays })}
                      placeholder={DEFAULT_FREE_TRIAL_DAYS}
                      live
                    />
                  </div>
                  <span className="shrink-0 pb-2.5 text-sm text-slate-600">jours</span>
                </div>
              ) : null}
            </div>
          ) : (
            <Toggle
              checked={config.collectEmails}
              onChange={(collectEmails) => onChange({ collectEmails })}
              label="Collecter les e-mails"
              subtext="Activer la création d'un client Stripe"
            />
          )}
          <div className="space-y-2">
            <Toggle
              checked={config.prefillFields}
              onChange={(prefillFields) => onChange({ prefillFields })}
              label="Préremplir les champs"
              subtext="À partir d'autres champs ou paramètres d'URL"
            />
            {config.prefillFields ? (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
                <SettingsReferenceField
                  label="Courriel du client"
                  value={config.prefillEmailRef}
                  onChange={(prefillEmailRef) => onChange({ prefillEmailRef })}
                  placeholder="Sélectionnez un champ d'adresse e-mail…"
                  live
                />
                <SettingsReferenceField
                  label="Nom du client"
                  value={config.prefillNameRef}
                  onChange={(prefillNameRef) => onChange({ prefillNameRef })}
                  placeholder="Sélectionnez un champ de nom…"
                  live
                />
                <SettingsReferenceField
                  label="Téléphone du client"
                  value={config.prefillPhoneRef}
                  onChange={(prefillPhoneRef) => onChange({ prefillPhoneRef })}
                  placeholder="Sélectionnez un champ de numéro de tél…"
                  live
                />
                {config.allowDiscountCodes && !isPwyw ? (
                  <SettingsReferenceField
                    label="Code de réduction"
                    value={config.prefillDiscountRef}
                    onChange={(prefillDiscountRef) => onChange({ prefillDiscountRef })}
                    placeholder="Sélectionnez un paramètre ou un champ…"
                    live
                  />
                ) : null}
              </div>
            ) : null}
          </div>

          <div data-payment-methods className="relative">
            <p className="mb-1.5 flex items-center gap-1 text-sm font-medium text-slate-800">
              Modes de paiement
              <span className="inline-flex text-slate-400" title="Moyens de paiement proposés via Stripe">
                <CircleHelp size={13} />
              </span>
            </p>
            <button
              type="button"
              onClick={() => setMethodsOpen((v) => !v)}
              className="flex min-h-[42px] w-full flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left"
            >
              {config.paymentMethods.length === 0 ? (
                <span className="text-sm text-slate-400">Sélectionnez au moins un mode de paiement</span>
              ) : (
                config.paymentMethods.map((id) => {
                  const option = PAYMENT_METHOD_OPTIONS.find((item) => item.id === id)
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                    >
                      {option?.label ?? id}
                      <button
                        type="button"
                        aria-label={`Retirer ${option?.label ?? id}`}
                        onClick={(event) => {
                          event.stopPropagation()
                          toggleMethod(id)
                        }}
                        className="rounded p-0.5 hover:bg-slate-200"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  )
                })
              )}
              <ChevronDown size={14} className="ml-auto shrink-0 text-slate-400" />
            </button>
            {methodsOpen && availableMethods.length > 0 ? (
              <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                {availableMethods.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      toggleMethod(item.id)
                    }}
                    className="block w-full px-3 py-2.5 text-left text-sm text-slate-800 hover:bg-slate-50"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <SettingsReferenceField
            label="Description du paiement Stripe"
            value={config.stripePaymentDescription}
            onChange={(stripePaymentDescription) => onChange({ stripePaymentDescription })}
            live
            hint="Visible sur le tableau de bord Stripe et les reçus."
          />
        </Section>

        <Section
          title="Apparence"
          icon={<Palette size={15} />}
          open={open.appearance}
          onToggle={() => setOpen((c) => ({ ...c, appearance: !c.appearance }))}
        >
          <SettingsReferenceField
            label="Texte du bouton"
            value={config.buttonText}
            onChange={(buttonText) => onChange({ buttonText })}
            placeholder={buttonPlaceholder}
            live
          />
          <div className="space-y-2">
            <Toggle
              checked={config.showTestimonial}
              onChange={(showTestimonial) => onChange({ showTestimonial })}
              label="Afficher le témoignage"
            />
            {config.showTestimonial ? (
              <button
                type="button"
                onClick={() => setTestimonialOpen(true)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Modifier le témoignage
              </button>
            ) : null}
          </div>
          <div className="space-y-2">
            <Toggle
              checked={config.showWarning}
              onChange={(showWarning) => onChange({ showWarning })}
              label="Afficher l'avertissement"
            />
            {config.showWarning ? (
              <SettingsReferenceField
                label=""
                value={config.warningText}
                onChange={(warningText) => onChange({ warningText })}
                placeholder={DEFAULT_WARNING_TEXT}
                live
              />
            ) : null}
          </div>
        </Section>

        <Section
          title="Après le paiement"
          icon={<CheckCircle2 size={15} />}
          open={open.after}
          onToggle={() => setOpen((c) => ({ ...c, after: !c.after }))}
        >
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-1">
            <Toggle
              checked={config.sendReceipt}
              onChange={(sendReceipt) => onChange({ sendReceipt })}
              label="Envoyer le reçu"
              subtext="Envoyez le reçu Stripe après l'achat"
            />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-800">
              Page de remerciement ou redirection
            </p>
            <button
              type="button"
              onClick={onGoToEnding}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-sm text-slate-600 hover:bg-slate-50"
            >
              <span>Pour changer, rendez-vous à la page de fin</span>
              <ChevronRight size={16} className="text-slate-400" />
            </button>
          </div>
        </Section>
      </div>

      {testimonialOpen ? (
        <EditTestimonialModal
          initial={config.testimonial}
          onClose={() => setTestimonialOpen(false)}
          onSave={(testimonial) => {
            onChange({ testimonial, showTestimonial: true })
            setTestimonialOpen(false)
          }}
        />
      ) : null}
    </div>
  )
}
