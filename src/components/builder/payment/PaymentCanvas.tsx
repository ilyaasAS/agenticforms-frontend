import { useEffect, useState, type ReactNode } from 'react'
import { CreditCard, Lock, Mail } from 'lucide-react'
import type { FormTheme } from '../../dashboard/forms/formData'
import { SafeCoverImage } from '../cover/SafeCoverImage'
import {
  clampPwywAmount,
  formatAfterTrialNote,
  formatDueToday,
  formatMoneyAmount,
  formatPaymentAmount,
  formatPaymentTotalCompact,
  formatTrialLabel,
  resolvePayButtonText,
  resolvePwywDefaultAmount,
  type PaymentConfig,
} from './paymentTypes'

type PaymentCanvasProps = {
  config: PaymentConfig
  theme: FormTheme
  editorMode?: boolean
  stripeConnected?: boolean
  onConnectStripe?: () => void
}

function StripeMark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden
      focusable="false"
    >
      <path
        fill="currentColor"
        d="M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 2.004-1.305 1.877 0 3.807.752 5.143 1.893l1.52-2.247C17.652 3.553 15.012 2.5 12.04 2.5 8.32 2.5 5.941 4.429 5.941 7.362c0 3.54 2.989 4.772 5.731 5.805 2.517.978 3.397 1.632 3.397 2.752 0 .955-.84 1.545-2.354 1.545-1.875 0-4.515-.921-6.13-2.281l-1.643 2.256c1.747 1.668 4.786 2.701 7.847 2.701 3.993 0 6.75-1.988 6.75-5.093-.001-3.441-2.652-4.681-5.563-5.897z"
      />
    </svg>
  )
}

function ProductThumb({
  src,
  sizeClass = 'h-14 w-14',
  theme,
}: {
  src: string | null
  sizeClass?: string
  theme: FormTheme
}) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg ${sizeClass}`}
      style={{ backgroundColor: theme.canvasBg }}
    >
      {src ? (
        <SafeCoverImage src={src} alt="" className="h-full w-full object-contain" />
      ) : (
        <CreditCard size={22} strokeWidth={1.5} className="opacity-40" style={{ color: theme.mutedColor }} />
      )}
    </span>
  )
}

function CardBrandIcons() {
  return (
    <span className="flex items-center gap-1 opacity-70" aria-hidden>
      <span className="rounded bg-[#1A1F71] px-1 py-0.5 text-[8px] font-bold text-white">VISA</span>
      <span className="rounded bg-[#EB001B] px-1 py-0.5 text-[8px] font-bold text-white">MC</span>
      <span className="rounded bg-[#2E77BC] px-1 py-0.5 text-[8px] font-bold text-white">AMEX</span>
    </span>
  )
}

function FakeField({
  theme,
  muted,
  children,
  className = '',
}: {
  theme: FormTheme
  muted?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={`rounded-lg border px-3 py-2.5 text-sm ${className}`}
      style={{
        borderColor: theme.inputBorder,
        backgroundColor: theme.inputBg,
        color: muted ? theme.mutedColor : theme.textColor,
      }}
    >
      {children}
    </div>
  )
}

export function PaymentCanvas({
  config,
  theme,
  editorMode = false,
  stripeConnected = false,
  onConnectStripe,
}: PaymentCanvasProps) {
  const isSubscription = config.paymentType === 'subscription'
  const isPwyw = config.paymentType === 'pay_what_you_want'
  const showEmail = isSubscription || config.collectEmails
  const showTrial = isSubscription && config.includeFreeTrial
  const priceLine = formatPaymentAmount(config)
  const totalCompact = formatPaymentTotalCompact(config)
  const name =
    config.productName.trim() || (isPwyw ? 'Votre produit ici' : 'Nom du produit')
  const description = config.productDescription.trim()
  const title = config.checkoutTitle.trim() || 'Finaliser la commande'
  const testimonial = config.testimonial

  const [chosenAmount, setChosenAmount] = useState<number | null>(() =>
    resolvePwywDefaultAmount(config),
  )

  useEffect(() => {
    setChosenAmount(resolvePwywDefaultAmount(config))
  }, [
    config.suggestPresetAmount,
    config.presetAmount,
    config.defineLimits,
    config.minAmount,
    config.maxAmount,
    config.currency,
    config.paymentType,
  ])

  const payLabel = resolvePayButtonText(config, isPwyw ? chosenAmount : null)
  const pwywTotal = formatMoneyAmount(chosenAmount ?? 0, config.currency)

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-8 px-2 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
      <div className="relative space-y-4 text-left">
        <h2 className="text-2xl font-semibold" style={{ color: theme.textColor }}>
          {title === 'Complete checkout' ? 'Finaliser la commande' : title}
        </h2>

        <div className="relative space-y-3">
          {showEmail ? (
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium" style={{ color: theme.mutedColor }}>
                E-mail
              </span>
              <FakeField theme={theme} muted className="flex items-center gap-2">
                <Mail size={16} className="opacity-60" aria-hidden />
                <span>email@exemple.fr</span>
              </FakeField>
            </label>
          ) : null}

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium" style={{ color: theme.mutedColor }}>
              Numéro de carte
            </span>
            <FakeField theme={theme} muted className="flex items-center justify-between">
              <span>1234 1234 1234 1234</span>
              <CardBrandIcons />
            </FakeField>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium" style={{ color: theme.mutedColor }}>
                Expiration
              </span>
              <FakeField theme={theme} muted>
                MM / AA
              </FakeField>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium" style={{ color: theme.mutedColor }}>
                CVC
              </span>
              <FakeField theme={theme} muted>
                CVC
              </FakeField>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium" style={{ color: theme.mutedColor }}>
                Pays
              </span>
              <FakeField theme={theme}>États-Unis</FakeField>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium" style={{ color: theme.mutedColor }}>
                Code postal
              </span>
              <FakeField theme={theme}>12345</FakeField>
            </label>
          </div>

          {editorMode && !stripeConnected ? (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-black/25 backdrop-blur-[1px]">
              <button
                type="button"
                className="pointer-events-auto inline-flex items-center gap-2.5 rounded-lg bg-[#635BFF] px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-[#5851e6]"
                onClick={onConnectStripe}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-[4px] bg-white text-[#635BFF]">
                  <StripeMark className="h-3.5 w-3.5" />
                </span>
                Se connecter à Stripe
              </button>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          disabled
          className="w-full rounded-xl px-4 py-3 text-sm font-semibold opacity-90"
          style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
        >
          {payLabel}
        </button>

        <p
          className="flex items-center justify-center gap-1.5 text-center text-[11px]"
          style={{ color: theme.mutedColor }}
        >
          <Lock size={12} aria-hidden />
          Paiement sécurisé par Stripe
        </p>

        {config.showWarning ? (
          <p className="text-center text-[11px] leading-relaxed" style={{ color: theme.mutedColor }}>
            {config.warningText}
          </p>
        ) : null}
      </div>

      <div className="space-y-4">
        {isPwyw ? (
          <div
            className="overflow-hidden rounded-2xl border shadow-sm"
            style={{ borderColor: theme.inputBorder, backgroundColor: theme.inputBg }}
          >
            <div className="space-y-4 p-4">
              <div className="flex flex-col items-center gap-3 text-center">
                <ProductThumb src={config.imageUrl} sizeClass="h-28 w-28" theme={theme} />
                <div className="min-w-0 w-full">
                  <p className="text-base font-semibold" style={{ color: theme.textColor }}>
                    {name}
                  </p>
                  {description ? (
                    <p className="mt-0.5 text-sm" style={{ color: theme.mutedColor }}>
                      {description}
                    </p>
                  ) : null}
                </div>
              </div>

              <label className="block">
                <span
                  className="mb-1.5 block text-center text-sm font-medium"
                  style={{ color: theme.textColor }}
                >
                  Choisissez le montant
                </span>
                <div
                  className="flex items-center gap-2 rounded-lg border px-3 py-2.5"
                  style={{
                    borderColor: theme.inputBorder,
                    backgroundColor: theme.canvasBg,
                    color: theme.textColor,
                  }}
                >
                  <input
                    type="number"
                    min={config.defineLimits ? config.minAmount : 0}
                    max={config.defineLimits ? config.maxAmount : undefined}
                    step="0.01"
                    value={chosenAmount ?? ''}
                    placeholder="Saisissez le montant"
                    onChange={(event) => {
                      const raw = event.target.value.trim()
                      if (!raw) {
                        setChosenAmount(null)
                        return
                      }
                      const next = Number.parseFloat(raw)
                      if (!Number.isFinite(next)) {
                        setChosenAmount(null)
                        return
                      }
                      setChosenAmount(clampPwywAmount(config, next))
                    }}
                    className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:font-normal placeholder:opacity-60"
                    style={{ color: theme.textColor }}
                  />
                  <span className="shrink-0 text-sm font-medium" style={{ color: theme.mutedColor }}>
                    {config.currency}
                  </span>
                </div>
              </label>

              <div
                className="flex items-center justify-between border-t pt-3 text-sm font-semibold"
                style={{ borderColor: theme.inputBorder, color: theme.textColor }}
              >
                <span>Total</span>
                <span className="tabular-nums">{pwywTotal ?? `— ${config.currency}`}</span>
              </div>
            </div>
          </div>
        ) : (
          <div
            className="overflow-hidden rounded-2xl border shadow-sm"
            style={{ borderColor: theme.inputBorder, backgroundColor: theme.inputBg }}
          >
            <div className="space-y-3 p-4">
              <div className="flex items-start gap-3">
                <ProductThumb src={config.imageUrl} theme={theme} />
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold" style={{ color: theme.textColor }}>
                    {name}
                  </p>
                  {description ? (
                    <p className="text-sm" style={{ color: theme.mutedColor }}>
                      {description}
                    </p>
                  ) : null}
                  {showTrial ? (
                    <p className="mt-1 text-sm font-medium" style={{ color: theme.textColor }}>
                      {formatTrialLabel(config.freeTrialDays)}
                    </p>
                  ) : priceLine ? (
                    <p
                      className="mt-1 text-base font-semibold tabular-nums"
                      style={{ color: theme.textColor }}
                    >
                      {priceLine}
                    </p>
                  ) : null}
                </div>
              </div>

              {config.allowDiscountCodes ? (
                <div className="flex gap-2">
                  <div
                    className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm"
                    style={{
                      borderColor: theme.inputBorder,
                      backgroundColor: theme.canvasBg,
                      color: theme.mutedColor,
                    }}
                  >
                    code de réduction
                  </div>
                  <button
                    type="button"
                    disabled
                    className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold opacity-80"
                    style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
                  >
                    Appliquer
                  </button>
                </div>
              ) : null}

              <div
                className="space-y-2 border-t pt-3 text-sm"
                style={{ borderColor: theme.inputBorder, color: theme.textColor }}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span>Total</span>
                  <span className="tabular-nums">{totalCompact ?? `— ${config.currency}`}</span>
                </div>
                {showTrial ? (
                  <>
                    <div className="flex items-center justify-between font-semibold">
                      <span>Total</span>
                      <span className="tabular-nums">{formatDueToday(config)}</span>
                    </div>
                    <p className="text-xs" style={{ color: theme.mutedColor }}>
                      {formatAfterTrialNote(config)}
                    </p>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        )}

        {config.showTestimonial ? (
          <div className="rounded-xl px-1 py-2" style={{ color: theme.textColor }}>
            <p className="text-sm leading-relaxed italic opacity-90">*{testimonial.text}*</p>
            <div className="mt-3 flex items-center gap-3">
              <span
                className="h-10 w-10 overflow-hidden rounded-full"
                style={{ backgroundColor: theme.inputBg }}
              >
                {testimonial.imageUrl ? (
                  <SafeCoverImage
                    src={testimonial.imageUrl}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </span>
              <span>
                <span className="block text-sm font-semibold">{testimonial.name}</span>
                <span className="block text-xs" style={{ color: theme.mutedColor }}>
                  {testimonial.handle}
                </span>
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
