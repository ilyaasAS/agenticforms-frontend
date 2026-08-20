export type PaymentType = 'one_time' | 'subscription' | 'pay_what_you_want'

export type PaymentMethodId =
  | 'card'
  | 'link'
  | 'klarna'
  | 'bancontact'
  | 'sepa_debit'
  | 'us_bank_account'
  | 'affirm'

export type BillingInterval = 'day' | 'week' | 'month' | 'year'

export type PaymentTestimonial = {
  name: string
  handle: string
  text: string
  imageUrl: string | null
}

export type PaymentConfig = {
  paymentType: PaymentType
  productName: string
  productDescription: string
  /** Montant (one_time ou subscription). */
  amount: number | null
  currency: string
  /** Intervalle de facturation (abonnement). */
  billingInterval: BillingInterval
  imageUrl: string | null
  /** Titre affiché au checkout (ex. Complete checkout). */
  checkoutTitle: string
  allowDiscountCodes: boolean
  collectEmails: boolean
  /** Abonnement : essai gratuit. */
  includeFreeTrial: boolean
  /** Nombre de jours (ex. « 14 ») ou référence dynamique. */
  freeTrialDays: string
  /** Pay what you want : montant suggéré. */
  suggestPresetAmount: boolean
  presetAmount: number
  /** Pay what you want : min / max. */
  defineLimits: boolean
  minAmount: number
  maxAmount: number
  prefillFields: boolean
  /** Références de préremplissage (tokens {{…}} ou vide). */
  prefillEmailRef: string
  prefillNameRef: string
  prefillPhoneRef: string
  prefillDiscountRef: string
  paymentMethods: PaymentMethodId[]
  stripePaymentDescription: string
  buttonText: string
  showTestimonial: boolean
  testimonial: PaymentTestimonial
  showWarning: boolean
  warningText: string
  sendReceipt: boolean
}

export const DEFAULT_PAYMENT_CURRENCY = 'EUR'
export const DEFAULT_CHECKOUT_TITLE = 'Complete checkout'
export const DEFAULT_STRIPE_PAYMENT_DESCRIPTION = 'Form payment'
export const DEFAULT_WARNING_TEXT =
  'By providing your card information, you allow this form to charge your card for future payments in accordance with their terms.'
export const DEFAULT_FREE_TRIAL_DAYS = '14'
export const DEFAULT_PRESET_AMOUNT = 10
export const DEFAULT_MIN_AMOUNT = 1
export const DEFAULT_MAX_AMOUNT = 100

export const DEFAULT_TESTIMONIAL: PaymentTestimonial = {
  name: 'Leslie Alexander',
  handle: '@lesliealexander',
  text:
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  imageUrl: null,
}

export const PAYMENT_CURRENCY_OPTIONS: Array<{ code: string; label: string }> = [
  { code: 'USD', label: 'USD - Dollar américain' },
  { code: 'EUR', label: 'EUR - Euro' },
  { code: 'GBP', label: 'GBP - Livre sterling' },
  { code: 'CAD', label: 'CAD - Dollar canadien' },
  { code: 'CHF', label: 'CHF - Franc suisse' },
  { code: 'AED', label: 'AED - Dirham des Émirats arabes unis' },
  { code: 'MAD', label: 'MAD - Dirham marocain' },
  { code: 'XOF', label: 'XOF - Franc CFA (BCEAO)' },
  { code: 'XAF', label: 'XAF - Franc CFA (BEAC)' },
]

export const BILLING_INTERVAL_OPTIONS: Array<{ id: BillingInterval; label: string }> = [
  { id: 'day', label: 'Jour' },
  { id: 'week', label: 'Semaine' },
  { id: 'month', label: 'Mois' },
  { id: 'year', label: 'Année' },
]

export const PAYMENT_METHOD_OPTIONS: Array<{
  id: PaymentMethodId
  label: string
  /** Devises pour lesquelles l’option est proposée (vide = toutes). */
  currencies?: string[]
}> = [
  { id: 'card', label: 'Carte' },
  { id: 'link', label: 'Link' },
  { id: 'klarna', label: 'Klarna', currencies: ['EUR', 'GBP', 'USD', 'CHF', 'DKK', 'NOK', 'SEK'] },
  { id: 'bancontact', label: 'Bancontact', currencies: ['EUR'] },
  { id: 'sepa_debit', label: 'Prélèvement SEPA', currencies: ['EUR'] },
  { id: 'us_bank_account', label: 'Compte bancaire américain', currencies: ['USD'] },
  { id: 'affirm', label: 'Affirm', currencies: ['USD', 'CAD'] },
]

export function paymentMethodOptionsForCurrency(currency: string) {
  const code = (currency || DEFAULT_PAYMENT_CURRENCY).trim().toUpperCase()
  return PAYMENT_METHOD_OPTIONS.filter(
    (option) => !option.currencies || option.currencies.includes(code),
  )
}

export function paymentTypeHint(type: PaymentType): string {
  if (type === 'subscription') return 'Vendre un abonnement ou une adhésion'
  if (type === 'pay_what_you_want') {
    return 'Pour les dons et les pourboires, le client choisit le montant'
  }
  return 'Pour les produits, les services ou les biens numériques'
}

export function paymentTypeLabel(type: PaymentType): string {
  if (type === 'subscription') return 'Abonnement'
  if (type === 'pay_what_you_want') return 'Payez ce que vous voulez'
  return 'Une seule fois'
}

function parseTestimonial(raw: unknown): PaymentTestimonial {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_TESTIMONIAL }
  const obj = raw as Record<string, unknown>
  return {
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name : DEFAULT_TESTIMONIAL.name,
    handle:
      typeof obj.handle === 'string' && obj.handle.trim() ? obj.handle : DEFAULT_TESTIMONIAL.handle,
    text: typeof obj.text === 'string' && obj.text.trim() ? obj.text : DEFAULT_TESTIMONIAL.text,
    imageUrl: typeof obj.imageUrl === 'string' && obj.imageUrl.trim() ? obj.imageUrl.trim() : null,
  }
}

function parseBillingInterval(raw: unknown): BillingInterval {
  if (raw === 'day' || raw === 'week' || raw === 'month' || raw === 'year') return raw
  return 'month'
}

export function defaultPaymentConfig(type: PaymentType): PaymentConfig {
  return {
    paymentType: type,
    productName: '',
    productDescription: '',
    amount: type === 'pay_what_you_want' ? null : 10,
    currency: DEFAULT_PAYMENT_CURRENCY,
    billingInterval: 'month',
    imageUrl: null,
    checkoutTitle: DEFAULT_CHECKOUT_TITLE,
    allowDiscountCodes: false,
    collectEmails: type === 'subscription',
    includeFreeTrial: false,
    freeTrialDays: DEFAULT_FREE_TRIAL_DAYS,
    suggestPresetAmount: type === 'pay_what_you_want',
    presetAmount: DEFAULT_PRESET_AMOUNT,
    defineLimits: type === 'pay_what_you_want',
    minAmount: DEFAULT_MIN_AMOUNT,
    maxAmount: DEFAULT_MAX_AMOUNT,
    prefillFields: false,
    prefillEmailRef: '',
    prefillNameRef: '',
    prefillPhoneRef: '',
    prefillDiscountRef: '',
    paymentMethods: ['card'],
    stripePaymentDescription: DEFAULT_STRIPE_PAYMENT_DESCRIPTION,
    buttonText: '',
    showTestimonial: false,
    testimonial: { ...DEFAULT_TESTIMONIAL },
    showWarning: false,
    warningText: DEFAULT_WARNING_TEXT,
    sendReceipt: true,
  }
}

function parsePaymentMethods(raw: unknown): PaymentMethodId[] {
  if (!Array.isArray(raw)) return ['card']
  const allowed = new Set<PaymentMethodId>([
    'card',
    'link',
    'klarna',
    'bancontact',
    'sepa_debit',
    'us_bank_account',
    'affirm',
  ])
  const methods = raw.filter((item): item is PaymentMethodId => {
    return typeof item === 'string' && allowed.has(item as PaymentMethodId)
  })
  return methods.length > 0 ? methods : ['card']
}

function parseAmount(type: PaymentType, raw: unknown): number | null {
  if (type === 'pay_what_you_want') return null
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.max(0, raw)
  return 10
}

function parsePositiveAmount(raw: unknown, fallback: number): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.max(0, raw)
  if (typeof raw === 'string' && raw.trim()) {
    const n = Number.parseFloat(raw)
    if (Number.isFinite(n)) return Math.max(0, n)
  }
  return fallback
}

export function normalizePaymentConfig(raw: unknown): PaymentConfig {
  if (!raw || typeof raw !== 'object') {
    return defaultPaymentConfig('one_time')
  }
  const obj = raw as Record<string, unknown>
  const type: PaymentType =
    obj.paymentType === 'subscription' || obj.paymentType === 'pay_what_you_want'
      ? obj.paymentType
      : 'one_time'
  const currency =
    typeof obj.currency === 'string' && obj.currency.trim()
      ? obj.currency.trim().toUpperCase()
      : DEFAULT_PAYMENT_CURRENCY
  const freeTrialDays =
    typeof obj.freeTrialDays === 'string' && obj.freeTrialDays.trim()
      ? obj.freeTrialDays
      : typeof obj.freeTrialDays === 'number' && Number.isFinite(obj.freeTrialDays)
        ? String(Math.max(1, Math.round(obj.freeTrialDays)))
        : DEFAULT_FREE_TRIAL_DAYS
  const isPwyw = type === 'pay_what_you_want'
  return {
    paymentType: type,
    productName: typeof obj.productName === 'string' ? obj.productName : '',
    productDescription: typeof obj.productDescription === 'string' ? obj.productDescription : '',
    amount: parseAmount(type, obj.amount),
    currency,
    billingInterval: parseBillingInterval(obj.billingInterval),
    imageUrl: typeof obj.imageUrl === 'string' && obj.imageUrl.trim() ? obj.imageUrl.trim() : null,
    checkoutTitle:
      typeof obj.checkoutTitle === 'string' && obj.checkoutTitle.trim()
        ? obj.checkoutTitle
        : DEFAULT_CHECKOUT_TITLE,
    allowDiscountCodes: !isPwyw && obj.allowDiscountCodes === true,
    collectEmails: type === 'subscription' ? true : obj.collectEmails === true,
    includeFreeTrial: type === 'subscription' && obj.includeFreeTrial === true,
    freeTrialDays,
    suggestPresetAmount: isPwyw ? obj.suggestPresetAmount !== false : obj.suggestPresetAmount === true,
    presetAmount: parsePositiveAmount(obj.presetAmount, DEFAULT_PRESET_AMOUNT),
    defineLimits: isPwyw ? obj.defineLimits !== false : obj.defineLimits === true,
    minAmount: parsePositiveAmount(obj.minAmount, DEFAULT_MIN_AMOUNT),
    maxAmount: parsePositiveAmount(obj.maxAmount, DEFAULT_MAX_AMOUNT),
    prefillFields: obj.prefillFields === true,
    prefillEmailRef: typeof obj.prefillEmailRef === 'string' ? obj.prefillEmailRef : '',
    prefillNameRef: typeof obj.prefillNameRef === 'string' ? obj.prefillNameRef : '',
    prefillPhoneRef: typeof obj.prefillPhoneRef === 'string' ? obj.prefillPhoneRef : '',
    prefillDiscountRef: typeof obj.prefillDiscountRef === 'string' ? obj.prefillDiscountRef : '',
    paymentMethods: parsePaymentMethods(obj.paymentMethods),
    stripePaymentDescription:
      typeof obj.stripePaymentDescription === 'string' && obj.stripePaymentDescription.trim()
        ? obj.stripePaymentDescription
        : DEFAULT_STRIPE_PAYMENT_DESCRIPTION,
    buttonText: typeof obj.buttonText === 'string' ? obj.buttonText : '',
    showTestimonial: obj.showTestimonial === true,
    testimonial: parseTestimonial(obj.testimonial),
    showWarning: obj.showWarning === true,
    warningText:
      typeof obj.warningText === 'string' && obj.warningText.trim()
        ? obj.warningText
        : DEFAULT_WARNING_TEXT,
    sendReceipt: obj.sendReceipt === true,
  }
}

/** Symbole court type Fillout ($, €, £…) — évite « $US » du locale fr-FR. */
export function currencyDisplaySymbol(currency: string): string {
  const code = currency.trim().toUpperCase()
  if (code === 'EUR') return '€'
  if (code === 'USD') return '$'
  if (code === 'GBP') return '£'
  if (code === 'CHF') return 'CHF'
  if (code === 'CAD') return 'CA$'
  if (code === 'AED') return 'AED'
  if (code === 'MAD') return 'MAD'
  if (code === 'XOF' || code === 'XAF') return 'CFA'
  return code || '€'
}

/** Montant formaté (ex. « 10,00 € », « 10,00 $ »). */
export function formatMoneyAmount(
  amount: number | null | undefined,
  currency: string,
): string | null {
  if (amount == null || !Number.isFinite(amount)) return null
  try {
    const number = new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)
    return `${number} ${currencyDisplaySymbol(currency)}`
  } catch {
    return `${amount} ${currencyDisplaySymbol(currency)}`
  }
}

export function billingIntervalShortLabel(interval: BillingInterval): string {
  if (interval === 'day') return 'jour'
  if (interval === 'week') return 'semaine'
  if (interval === 'year') return 'an'
  return 'mois'
}

export function billingIntervalPerLabel(interval: BillingInterval): string {
  if (interval === 'day') return 'par jour'
  if (interval === 'week') return 'par semaine'
  if (interval === 'year') return 'par an'
  return 'par mois'
}

export function billingIntervalSlashLabel(interval: BillingInterval): string {
  if (interval === 'day') return '/jour'
  if (interval === 'week') return '/semaine'
  if (interval === 'year') return '/an'
  return '/mois'
}

/** Prix affiché (one_time ou « 10,00 $ par mois »). */
export function formatPaymentAmount(config: PaymentConfig): string | null {
  if (config.paymentType === 'pay_what_you_want') return null
  const money = formatMoneyAmount(config.amount, config.currency)
  if (!money) return null
  if (config.paymentType === 'subscription') {
    return `${money} ${billingIntervalPerLabel(config.billingInterval)}`
  }
  return money
}

/** Total compact (ex. « 10,00 $/mois »). */
export function formatPaymentTotalCompact(config: PaymentConfig): string | null {
  if (config.paymentType === 'pay_what_you_want') return null
  const money = formatMoneyAmount(config.amount, config.currency)
  if (!money) return null
  if (config.paymentType === 'subscription') {
    return `${money}${billingIntervalSlashLabel(config.billingInterval)}`
  }
  return money
}

export function formatDueToday(config: PaymentConfig): string {
  const money = formatMoneyAmount(0, config.currency) ?? `0 ${config.currency}`
  return `${money} dû aujourd'hui`
}

export function formatPaidToday(config: PaymentConfig): string {
  const money = formatMoneyAmount(0, config.currency) ?? `0 ${config.currency}`
  return `${money} payés aujourd'hui`
}

export function formatTrialLabel(days: string | number): string {
  const n = resolveFreeTrialDays(days)
  return `${n} jour${n > 1 ? 's' : ''} gratuit${n > 1 ? 's' : ''}`
}

/** Résout le nombre de jours d’essai (références non résolues → défaut 14). */
export function resolveFreeTrialDays(raw: string | number | null | undefined): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.max(1, Math.round(raw))
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed) return Number.parseInt(DEFAULT_FREE_TRIAL_DAYS, 10)
    const n = Number.parseInt(trimmed, 10)
    if (Number.isFinite(n) && String(n) === trimmed) return Math.max(1, n)
    // Référence dynamique : aperçu éditeur avec la valeur par défaut
    const match = trimmed.match(/^\d+/)
    if (match) return Math.max(1, Number.parseInt(match[0], 10))
  }
  return Number.parseInt(DEFAULT_FREE_TRIAL_DAYS, 10)
}

export function formatAfterTrialNote(config: PaymentConfig): string {
  const compact = formatPaymentTotalCompact(config)
  return compact ? `${compact} après la période d'essai` : 'Après la période d’essai'
}

/** Montant initial PWYW : suggestion, sinon `null` (champ vide Fillout). */
export function resolvePwywDefaultAmount(config: PaymentConfig): number | null {
  if (!config.suggestPresetAmount) return null
  let value = config.presetAmount
  if (config.defineLimits) {
    value = Math.max(config.minAmount, Math.min(config.maxAmount, value))
  }
  return Math.max(0, value)
}

export function clampPwywAmount(config: PaymentConfig, amount: number): number {
  let value = Number.isFinite(amount) ? Math.max(0, amount) : 0
  if (config.defineLimits) {
    value = Math.max(config.minAmount, Math.min(config.maxAmount, value))
  }
  return value
}

export function resolvePayButtonText(
  config: PaymentConfig,
  chosenAmount?: number | null,
): string {
  const custom = config.buttonText.trim()
  if (custom) {
    if (custom.toLowerCase() === 'start trial') return 'Essai gratuit'
    return custom
  }
  if (config.paymentType === 'subscription') {
    if (config.includeFreeTrial) return 'Essai gratuit'
    return "S'abonner"
  }
  if (config.paymentType === 'pay_what_you_want') {
    const amount =
      chosenAmount != null && Number.isFinite(chosenAmount)
        ? chosenAmount
        : config.defineLimits
          ? config.maxAmount
          : null
    const money = amount != null ? formatMoneyAmount(amount, config.currency) : null
    return money ? `Payez ${money}` : 'Payer'
  }
  const formatted = formatPaymentAmount(config)
  if (formatted) return `Payez ${formatted}`
  return 'Payer'
}

export function resolveButtonPlaceholder(config: PaymentConfig): string {
  if (config.paymentType === 'subscription') {
    if (config.includeFreeTrial) return 'Start trial'
    return "S'abonner"
  }
  if (config.paymentType === 'pay_what_you_want') {
    const amount = resolvePwywDefaultAmount(config)
    const fallback = config.defineLimits ? config.maxAmount : null
    const money = formatMoneyAmount(amount ?? fallback, config.currency)
    return money ? `Payez ${money}` : 'Payer'
  }
  const formatted = formatPaymentAmount(config)
  if (formatted) return `Payez ${formatted}`
  return 'Payer'
}
