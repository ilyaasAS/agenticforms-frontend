import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js'
import { loadStripe, type Stripe } from '@stripe/stripe-js'
import { CreditCard, Lock } from 'lucide-react'
import { createPublicPaymentIntent, confirmPublicPayment } from '../../../api/stripeApi'
import { ApiError } from '../../../auth/types'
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

type PublicPaymentCheckoutProps = {
  formId: number | string
  pageId: string
  config: PaymentConfig
  theme: FormTheme
  paid: boolean
  emailPrefill?: string | null
  discountPrefill?: string | null
  isPreview?: boolean
  onPaid: (paymentIntentId: string) => void
}

function formatStripeMinorAmount(amountMinor: number, currency: string): string {
  const code = (currency || 'EUR').trim().toUpperCase()
  const zeroDecimal = new Set([
    'BIF', 'CLP', 'DJF', 'GNF', 'JPY', 'KMF', 'KRW', 'MGA', 'PYG', 'RWF', 'UGX',
    'VND', 'VUV', 'XAF', 'XOF', 'XPF',
  ])
  const major = zeroDecimal.has(code) ? amountMinor : amountMinor / 100
  return formatMoneyAmount(major, code) ?? `${major} ${code}`
}

function ProductSummary({
  config,
  theme,
  amountLabel,
  originalAmountLabel,
  discountLabel,
}: {
  config: PaymentConfig
  theme: FormTheme
  amountLabel: string
  originalAmountLabel?: string | null
  discountLabel?: string | null
}) {
  const name = config.productName.trim() || 'Produit'
  const description = config.productDescription.trim()
  const showTrial = config.paymentType === 'subscription' && config.includeFreeTrial
  const afterTrialNote = showTrial
    ? (discountLabel
        ? `${amountLabel} après la période d'essai`
        : formatAfterTrialNote(config))
    : null
  return (
    <div
      className="overflow-hidden rounded-2xl border shadow-sm"
      style={{ borderColor: theme.inputBorder, backgroundColor: theme.inputBg }}
    >
      <div className="space-y-3 p-4">
        <div className="flex gap-3">
          <span
            className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg"
            style={{ backgroundColor: theme.canvasBg }}
          >
            {config.imageUrl ? (
              <SafeCoverImage src={config.imageUrl} alt="" className="h-full w-full object-contain" />
            ) : (
              <CreditCard size={22} strokeWidth={1.5} className="opacity-40" style={{ color: theme.mutedColor }} />
            )}
          </span>
          <div className="min-w-0 flex-1 text-left">
            <p className="truncate text-sm font-semibold" style={{ color: theme.textColor }}>
              {name}
            </p>
            {description ? (
              <p className="mt-0.5 line-clamp-2 text-xs" style={{ color: theme.mutedColor }}>
                {description}
              </p>
            ) : null}
            {showTrial ? (
              <p className="mt-2 text-sm font-medium" style={{ color: theme.textColor }}>
                {formatTrialLabel(config.freeTrialDays)}
              </p>
            ) : null}
            {!showTrial && originalAmountLabel ? (
              <p className="mt-2 text-xs line-through opacity-70" style={{ color: theme.mutedColor }}>
                {originalAmountLabel}
              </p>
            ) : null}
            {!showTrial ? (
              <p className="mt-1 text-sm font-medium" style={{ color: theme.textColor }}>
                {amountLabel}
              </p>
            ) : null}
            {discountLabel ? (
              <p className="mt-1 text-xs font-medium text-emerald-700">
                Code promo : {discountLabel}
              </p>
            ) : null}
          </div>
        </div>
        <div
          className="space-y-1.5 border-t pt-3 text-sm"
          style={{ borderColor: theme.inputBorder, color: theme.textColor }}
        >
          {showTrial ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span style={{ color: theme.mutedColor }}>Total</span>
                <span className="font-semibold tabular-nums">{formatDueToday(config)}</span>
              </div>
              {originalAmountLabel ? (
                <p className="text-xs line-through opacity-70" style={{ color: theme.mutedColor }}>
                  {originalAmountLabel}
                </p>
              ) : null}
              {afterTrialNote ? (
                <p className="text-xs" style={{ color: theme.mutedColor }}>
                  {afterTrialNote}
                </p>
              ) : null}
            </>
          ) : (
            <div className="flex items-center justify-between gap-2 font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{amountLabel}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function CheckoutForm({
  config,
  theme,
  payLabel,
  mode,
  onPaid,
}: {
  config: PaymentConfig
  theme: FormTheme
  payLabel: string
  mode: 'payment' | 'setup'
  onPaid: (paymentIntentId: string) => void | Promise<void>
}) {
  const stripe = useStripe()
  const elements = useElements()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!stripe || !elements) return
    setSubmitting(true)
    setError(null)
    if (mode === 'setup') {
      const result = await stripe.confirmSetup({
        elements,
        redirect: 'if_required',
        confirmParams: {
          return_url: window.location.href,
        },
      })
      setSubmitting(false)
      if (result.error) {
        setError(result.error.message || 'La confirmation a échoué. Réessayez.')
        return
      }
      const intent = result.setupIntent
      if (intent?.status === 'succeeded') {
        await onPaid(intent.id)
        return
      }
      setError('Confirmation incomplète. Réessayez.')
      return
    }

    const result = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
      confirmParams: {
        return_url: window.location.href,
      },
    })
    setSubmitting(false)
    if (result.error) {
      setError(result.error.message || 'Le paiement a échoué. Réessayez.')
      return
    }
    const intent = result.paymentIntent
    if (intent?.status === 'succeeded' || intent?.status === 'processing') {
      await onPaid(intent.id)
      return
    }
    setError('Paiement incomplet. Réessayez.')
  }

  const allowLink = config.paymentMethods.includes('link')

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4 text-left">
      <PaymentElement
        options={{
          layout: 'tabs',
          wallets: {
            link: allowLink ? 'auto' : 'never',
          },
        }}
      />
      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={!stripe || !elements || submitting}
        className="w-full rounded-xl px-4 py-3 text-sm font-semibold disabled:opacity-60"
        style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
      >
        {submitting ? (mode === 'setup' ? 'Confirmation…' : 'Paiement…') : payLabel}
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
    </form>
  )
}

export function PublicPaymentCheckout({
  formId,
  pageId,
  config,
  theme,
  paid,
  emailPrefill,
  discountPrefill,
  isPreview = false,
  onPaid,
}: PublicPaymentCheckoutProps) {
  const isPwyw = config.paymentType === 'pay_what_you_want'
  const isSubscription = config.paymentType === 'subscription'
  const showEmail = isSubscription || config.collectEmails
  const showDiscount = config.allowDiscountCodes && !isPwyw
  const [chosenAmount, setChosenAmount] = useState<number | null>(() =>
    resolvePwywDefaultAmount(config),
  )
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [publishableKey, setPublishableKey] = useState<string | null>(null)
  const [connectedAccountId, setConnectedAccountId] = useState<string | null>(null)
  const [checkoutMode, setCheckoutMode] = useState<'payment' | 'setup'>('payment')
  const [chargedAmountMinor, setChargedAmountMinor] = useState<number | null>(null)
  const [originalAmountMinor, setOriginalAmountMinor] = useState<number | null>(null)
  const [appliedDiscountLabel, setAppliedDiscountLabel] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [email, setEmail] = useState(emailPrefill?.trim() || '')
  const [discountCode, setDiscountCode] = useState(discountPrefill?.trim() || '')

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

  useEffect(() => {
    if (emailPrefill?.trim()) setEmail(emailPrefill.trim())
  }, [emailPrefill])

  useEffect(() => {
    if (discountPrefill?.trim()) setDiscountCode(discountPrefill.trim())
  }, [discountPrefill])

  const baseAmountLabel = isPwyw
    ? formatMoneyAmount(chosenAmount ?? 0, config.currency) ?? formatMoneyAmount(0, config.currency) ?? '0'
    : formatPaymentTotalCompact(config)
      || formatPaymentAmount(config)
      || formatMoneyAmount(config.amount, config.currency)
      || '—'

  const amountLabel =
    chargedAmountMinor != null
      ? isSubscription
        ? `${formatStripeMinorAmount(chargedAmountMinor, config.currency)}${billingIntervalSlashForConfig(config)}`
        : formatStripeMinorAmount(chargedAmountMinor, config.currency)
      : baseAmountLabel

  const originalAmountLabel =
    originalAmountMinor != null && chargedAmountMinor != null && originalAmountMinor !== chargedAmountMinor
      ? isSubscription
        ? `${formatStripeMinorAmount(originalAmountMinor, config.currency)}${billingIntervalSlashForConfig(config)}`
        : formatStripeMinorAmount(originalAmountMinor, config.currency)
      : null

  const payLabel = (() => {
    if (chargedAmountMinor != null && !isSubscription && !config.buttonText.trim()) {
      return `Payez ${formatStripeMinorAmount(chargedAmountMinor, config.currency)}`
    }
    return resolvePayButtonText(config, isPwyw ? chosenAmount : null)
  })()

  const stripePromise = useMemo(() => {
    if (!publishableKey) return null
    const options = connectedAccountId ? { stripeAccount: connectedAccountId } : undefined
    return loadStripe(publishableKey, options) as Promise<Stripe | null>
  }, [publishableKey, connectedAccountId])

  async function notifyPaymentConfirmed(paymentIntentId: string) {
    if (isPreview || paymentIntentId === 'preview_payment') {
      onPaid(paymentIntentId)
      return
    }
    try {
      await confirmPublicPayment(formId, {
        paymentIntentId,
        pageId,
        email: email.trim() || undefined,
      })
    } catch {
      // Le paiement Stripe a réussi : on continue même si l'e-mail échoue.
    }
    onPaid(paymentIntentId)
  }

  async function startCheckout() {
    if (isPreview) {
      await notifyPaymentConfirmed('preview_payment')
      return
    }
    let amountForIntent: number | undefined
    if (isPwyw) {
      const amount = clampPwywAmount(config, chosenAmount ?? 0)
      if (amount <= 0) {
        setError('Saisissez un montant valide.')
        return
      }
      setChosenAmount(amount)
      amountForIntent = amount
    }
    if (showEmail && !email.trim()) {
      setError('Indiquez votre e-mail pour continuer.')
      return
    }

    setLoading(true)
    setError(null)
    try {
      const intent = await createPublicPaymentIntent(formId, {
        pageId,
        email: showEmail ? email.trim() : undefined,
        amount: amountForIntent,
        discountCode: showDiscount && discountCode.trim() ? discountCode.trim() : undefined,
      })
      setClientSecret(intent.clientSecret)
      setPublishableKey(intent.publishableKey)
      setConnectedAccountId(intent.connectedAccountId)
      setCheckoutMode(intent.mode === 'setup' ? 'setup' : 'payment')
      setChargedAmountMinor(intent.amount)
      setOriginalAmountMinor(intent.originalAmount ?? null)
      setAppliedDiscountLabel(intent.discountLabel ?? null)
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Impossible de démarrer le paiement. Réessayez.'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  if (paid) {
    return (
      <div className="mx-auto w-full max-w-xl space-y-3 px-2 text-center">
        <p className="text-lg font-semibold" style={{ color: theme.textColor }}>
          {isSubscription
            ? config.includeFreeTrial
              ? 'Essai gratuit confirmé'
              : 'Abonnement confirmé'
            : 'Paiement confirmé'}
        </p>
        <p className="text-sm" style={{ color: theme.mutedColor }}>
          {isSubscription && config.includeFreeTrial
            ? `${formatTrialLabel(config.freeTrialDays)}. Vous pouvez continuer le formulaire.`
            : 'Vous pouvez continuer le formulaire.'}
        </p>
      </div>
    )
  }

  if (clientSecret && stripePromise) {
    return (
      <div className="mx-auto grid w-full max-w-4xl gap-8 px-2 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold text-left" style={{ color: theme.textColor }}>
            {config.checkoutTitle.trim() || 'Finaliser la commande'}
          </h2>
          {showEmail ? (
            <p className="text-left text-sm" style={{ color: theme.mutedColor }}>
              E-mail : <span style={{ color: theme.textColor }}>{email}</span>
            </p>
          ) : null}
          {appliedDiscountLabel ? (
            <p className="text-left text-sm text-emerald-700">
              Réduction appliquée ({appliedDiscountLabel})
              {discountCode.trim() ? ` · ${discountCode.trim()}` : ''}
            </p>
          ) : null}
          {isSubscription && config.includeFreeTrial ? (
            <p className="text-left text-sm" style={{ color: theme.mutedColor }}>
              {formatTrialLabel(config.freeTrialDays)} · {formatDueToday(config)}
            </p>
          ) : null}
          <Elements
            stripe={stripePromise}
            options={{
              clientSecret,
              appearance: {
                theme: 'stripe',
                variables: {
                  colorPrimary: theme.buttonBg,
                  colorText: theme.textColor,
                  colorBackground: theme.inputBg,
                  borderRadius: '8px',
                },
              },
            }}
          >
            <CheckoutForm
              config={config}
              theme={theme}
              payLabel={payLabel}
              mode={checkoutMode}
              onPaid={notifyPaymentConfirmed}
            />
          </Elements>
        </div>
        <ProductSummary
          config={config}
          theme={theme}
          amountLabel={amountLabel}
          originalAmountLabel={originalAmountLabel}
          discountLabel={appliedDiscountLabel}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-8 px-2 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
      <div className="space-y-4 text-left">
        <h2 className="text-2xl font-semibold" style={{ color: theme.textColor }}>
          {config.checkoutTitle.trim() || 'Finaliser la commande'}
        </h2>
        {isPwyw ? (
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium" style={{ color: theme.mutedColor }}>
              Montant
            </span>
            <input
              type="number"
              min={config.defineLimits ? config.minAmount : 0}
              max={config.defineLimits ? config.maxAmount : undefined}
              step="0.01"
              value={chosenAmount ?? ''}
              onChange={(event) => {
                const next = Number.parseFloat(event.target.value)
                setChosenAmount(Number.isFinite(next) ? next : null)
              }}
              className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none"
              style={{
                borderColor: theme.inputBorder,
                backgroundColor: theme.inputBg,
                color: theme.textColor,
              }}
            />
          </label>
        ) : null}
        {showEmail ? (
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium" style={{ color: theme.mutedColor }}>
              E-mail
            </span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none"
              style={{
                borderColor: theme.inputBorder,
                backgroundColor: theme.inputBg,
                color: theme.textColor,
              }}
              placeholder="email@exemple.fr"
            />
          </label>
        ) : null}
        {showDiscount ? (
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium" style={{ color: theme.mutedColor }}>
              Code de réduction
            </span>
            <input
              type="text"
              value={discountCode}
              onChange={(event) => setDiscountCode(event.target.value)}
              className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none uppercase"
              style={{
                borderColor: theme.inputBorder,
                backgroundColor: theme.inputBg,
                color: theme.textColor,
              }}
              placeholder="EX. PROMO20"
              autoCapitalize="characters"
            />
          </label>
        ) : null}
        {error ? (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="button"
          disabled={loading}
          onClick={() => void startCheckout()}
          className="w-full rounded-xl px-4 py-3 text-sm font-semibold disabled:opacity-60"
          style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
        >
          {loading
            ? 'Préparation…'
            : isPreview
              ? 'Simuler le paiement (aperçu)'
              : `Continuer — ${payLabel}`}
        </button>
        <p
          className="flex items-center justify-center gap-1.5 text-center text-[11px]"
          style={{ color: theme.mutedColor }}
        >
          <Lock size={12} aria-hidden />
          Paiement sécurisé par Stripe
        </p>
      </div>
      <ProductSummary config={config} theme={theme} amountLabel={amountLabel} />
    </div>
  )
}

function billingIntervalSlashForConfig(config: PaymentConfig): string {
  const interval = config.billingInterval
  if (interval === 'day') return '/jour'
  if (interval === 'week') return '/semaine'
  if (interval === 'year') return '/an'
  return '/mois'
}
