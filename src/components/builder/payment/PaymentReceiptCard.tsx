import { CreditCard } from 'lucide-react'
import type { FormTheme } from '../../dashboard/forms/formData'
import { SafeCoverImage } from '../cover/SafeCoverImage'
import {
  formatAfterTrialNote,
  formatMoneyAmount,
  formatPaidToday,
  formatPaymentAmount,
  formatPaymentTotalCompact,
  formatTrialLabel,
  resolvePwywDefaultAmount,
  type PaymentConfig,
} from './paymentTypes'

type PaymentReceiptCardProps = {
  config: PaymentConfig
  theme: FormTheme
  className?: string
}

export function PaymentReceiptCard({ config, theme, className = '' }: PaymentReceiptCardProps) {
  const isSubscription = config.paymentType === 'subscription'
  const isPwyw = config.paymentType === 'pay_what_you_want'
  const showTrial = isSubscription && config.includeFreeTrial
  const priceLine = formatPaymentAmount(config)
  const totalCompact = isPwyw
    ? formatMoneyAmount(
        config.suggestPresetAmount ? resolvePwywDefaultAmount(config) ?? 0 : 0,
        config.currency,
      )
    : formatPaymentTotalCompact(config)
  const name = config.productName.trim() || (isPwyw ? 'Votre produit ici' : 'Produit')
  const description =
    config.productDescription.trim() || (isPwyw ? 'Description vide' : name)

  return (
    <div
      className={`w-full rounded-2xl border px-4 py-4 text-left shadow-sm ${className}`}
      style={{
        borderColor: theme.inputBorder,
        backgroundColor: theme.inputBg,
        color: theme.textColor,
      }}
    >
      <p className="text-base font-semibold">Payment receipt</p>
      <div
        className="mt-3 flex items-start gap-3 rounded-xl px-3 py-3"
        style={{ backgroundColor: theme.canvasBg }}
      >
        <span
          className="h-12 w-12 shrink-0 overflow-hidden rounded-lg"
          style={{ backgroundColor: theme.inputBg }}
        >
          {config.imageUrl ? (
            <SafeCoverImage src={config.imageUrl} alt="" className="h-full w-full object-contain" />
          ) : (
            <span
              className="flex h-full w-full items-center justify-center"
              style={{ color: theme.mutedColor }}
            >
              <CreditCard size={18} aria-hidden />
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{name}</span>
          <span className="mt-0.5 block truncate text-xs" style={{ color: theme.mutedColor }}>
            {description}
          </span>
          {showTrial ? (
            <span className="mt-1 block text-sm font-medium">{formatTrialLabel(config.freeTrialDays)}</span>
          ) : priceLine && !isSubscription ? (
            <span className="mt-1 block text-sm font-semibold tabular-nums">{priceLine}</span>
          ) : null}
        </span>
      </div>
      <div
        className="mt-3 space-y-1.5 border-t pt-3 text-sm"
        style={{ borderColor: theme.inputBorder }}
      >
        {showTrial ? (
          <>
            <div className="flex items-center justify-between font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{totalCompact ?? `— ${config.currency}`}</span>
            </div>
            <div className="flex items-center justify-between font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatPaidToday(config)}</span>
            </div>
            <p className="text-xs" style={{ color: theme.mutedColor }}>
              {formatAfterTrialNote(config)}
            </p>
          </>
        ) : isSubscription ? (
          <div className="flex items-center justify-between font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{totalCompact ?? `— ${config.currency}`}</span>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <span style={{ color: theme.mutedColor }}>Subtotal</span>
              <span className="font-medium tabular-nums">
                {totalCompact ?? `— ${config.currency}`}
              </span>
            </div>
            <div className="flex items-center justify-between font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{totalCompact ?? `— ${config.currency}`}</span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
