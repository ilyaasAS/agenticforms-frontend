import type { Calculation } from '../logic/types'
import type { FormPage, FormQuestion } from '../../dashboard/forms/formData'
import type { FieldSettings } from '../../../forms/types'
import { DEFAULT_COVER_BUTTON_TEXT, getCoverButtonText } from './coverTypes'

export type CoverButtonResolveContext = {
  questions?: FormQuestion[]
  calculations?: Calculation[]
  /** Paramètres URL (clé → valeur). */
  urlParams?: Record<string, string | null | undefined>
  /** Enrichissement contact optionnel. */
  contact?: {
    name?: string | null
    email?: string | null
    phone?: string | null
    company?: string | null
  }
  /** Réponses champs (id → valeur) pour {{field:id}}. */
  fieldValues?: Record<number, string | null | undefined>
  /** Valeurs calculs (id → valeur). */
  calcValues?: Record<string, string | null | undefined>
  now?: Date
  locale?: string
}

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function formatDateFr(date: Date, locale = 'fr-FR'): string {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function formatTimeFr(date: Date, locale = 'fr-FR'): string {
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base)
  d.setDate(d.getDate() + days)
  return d
}

function resolveDateToken(token: string, now: Date, locale: string): string | null {
  // date.today | date.yesterday | date.tomorrow | date.now | date.plus_days:N
  if (token === 'date.today') return formatDateFr(now, locale)
  if (token === 'date.yesterday') return formatDateFr(addDays(now, -1), locale)
  if (token === 'date.tomorrow') return formatDateFr(addDays(now, 1), locale)
  if (token === 'date.now') return formatTimeFr(now, locale)
  const plus = /^date\.plus_days:(-?\d+)$/.exec(token)
  if (plus) {
    return formatDateFr(addDays(now, Number(plus[1])), locale)
  }
  return null
}

function resolveUrlToken(token: string, params: Record<string, string | null | undefined>): string | null {
  // Toute clé : {{url.utm_source}}, {{url.prenom}}, {{url.ref_code}}, …
  if (!token.startsWith('url.')) return null
  const key = token.slice(4).trim()
  if (!key) return ''
  const value = params[key]
  if (value == null) return ''
  const text = String(value)
  return text.length > 0 ? text : ''
}

function resolveContactToken(
  token: string,
  contact: CoverButtonResolveContext['contact'],
): string | null {
  if (!token.startsWith('contact.')) return null
  const key = token.slice(8) as 'name' | 'email' | 'phone' | 'company'
  const value = contact?.[key]
  return value != null && String(value).length > 0 ? String(value) : ''
}

function resolveFieldToken(
  token: string,
  ctx: CoverButtonResolveContext,
): string | null {
  const match = /^field:(\d+)$/.exec(token)
  if (!match) return null
  const id = Number(match[1])
  const fromValues = ctx.fieldValues?.[id]
  if (fromValues != null && String(fromValues).length > 0) return String(fromValues)
  // En builder : afficher le label du champ comme aperçu.
  const question = ctx.questions?.find((q) => q.id_question === id)
  if (question?.texte_question) return question.texte_question
  return ''
}

function resolveCalcToken(token: string, ctx: CoverButtonResolveContext): string | null {
  const match = /^calc:(.+)$/.exec(token)
  if (!match) return null
  const id = match[1]
  const values = ctx.calcValues
  if (values && Object.prototype.hasOwnProperty.call(values, id)) {
    // Inclut "0" (nombre) : ne pas retomber sur le nom du calcul.
    return String(values[id] ?? '')
  }
  const calc = ctx.calculations?.find((c) => c.id === id)
  if (calc?.name) return calc.name
  return ''
}

/**
 * Remplace les jetons `{{...}}` (date, url, field, calc, contact).
 * Ne change pas le texte s’il n’y a aucun jeton.
 */
export function resolveTemplateTokens(
  template: string | null | undefined,
  ctx: CoverButtonResolveContext = {},
): string {
  const raw = template ?? ''
  if (!raw.includes('{{')) return raw

  const now = ctx.now ?? new Date()
  const locale = ctx.locale ?? 'fr-FR'
  const urlParams =
    ctx.urlParams ??
    (typeof window !== 'undefined'
      ? Object.fromEntries(new URLSearchParams(window.location.search))
      : {})

  return raw.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_full, inner: string) => {
    const token = inner.trim()
    const date = resolveDateToken(token, now, locale)
    if (date != null) return date
    const url = resolveUrlToken(token, urlParams)
    if (url != null) return url
    const contact = resolveContactToken(token, ctx.contact)
    if (contact != null) return contact
    const field = resolveFieldToken(token, ctx)
    if (field != null) return field
    const calc = resolveCalcToken(token, ctx)
    if (calc != null) return calc
    return ''
  })
}

/**
 * Remplace les jetons `{{...}}` du texte de bouton couverture.
 * Jetons supportés : date.*, url.*, field:id, calc:id, contact.*.
 */
export function resolveCoverButtonText(
  template: string | null | undefined,
  ctx: CoverButtonResolveContext = {},
): string {
  const raw = template?.trim()
  if (!raw || raw === 'Start') return DEFAULT_COVER_BUTTON_TEXT
  return resolveTemplateTokens(raw, ctx)
}

const SETTINGS_TEMPLATE_KEYS: Array<keyof FieldSettings> = [
  'caption',
  'defaultValue',
  'errorMessage',
  'validationRegex',
  'buttonLabel',
  'pickerAddButtonText',
  'pickerChangeButtonText',
  'pickerSearchPlaceholder',
  'subformButtonText',
  'subformSubmissionText',
  'startPlaceholder',
  'endPlaceholder',
  'signatureHeader',
  'defaultAddress',
  'defaultAddress2',
  'defaultCity',
  'defaultZip',
  'defaultState',
  'sliderLeftLabel',
  'sliderRightLabel',
  'scaleLeftLabel',
  'scaleRightLabel',
  'minDate',
  'maxDate',
  'minTime',
  'maxTime',
  'defaultStartDate',
  'defaultEndDate',
]

const SETTINGS_NUMERIC_TEMPLATE_KEYS: Array<keyof FieldSettings> = [
  'minLength',
  'maxLength',
  'minFiles',
  'maxFiles',
]

/** Résout un réglage nombre-ou-référence (`5` ou `{{field:12}}`). */
export function resolveNumericTemplate(
  raw: number | string | null | undefined,
  ctx: CoverButtonResolveContext = {},
): number | null {
  if (raw == null) return null
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw > 0 ? raw : null
  }
  const text = resolveTemplateTokens(String(raw), ctx).trim()
  if (!text || text.includes('{{')) return null
  const n = Number(text)
  return Number.isFinite(n) && n > 0 ? n : null
}

/** Applique les jetons `{{…}}` aux textes / longueurs des paramètres de champ. */
export function applyTemplatesToFieldSettings(
  settings: FieldSettings | null | undefined,
  ctx: CoverButtonResolveContext = {},
): FieldSettings | undefined {
  if (!settings) return settings ?? undefined
  let changed = false
  const next: FieldSettings = { ...settings }
  for (const key of SETTINGS_TEMPLATE_KEYS) {
    const value = next[key]
    if (typeof value !== 'string' || !value.includes('{{')) continue
    ;(next as Record<string, unknown>)[key] = resolveTemplateTokens(value, ctx)
    changed = true
  }
  for (const key of SETTINGS_NUMERIC_TEMPLATE_KEYS) {
    const value = next[key]
    if (typeof value !== 'string' || !value.includes('{{')) continue
    const resolved = resolveNumericTemplate(value, ctx)
    ;(next as Record<string, unknown>)[key] = resolved
    changed = true
  }
  return changed ? next : settings
}

/** Résout libellé, placeholder et paramètres d’un champ public / canvas. */
export function applyTemplatesToPublicField<
  T extends {
    label?: string
    placeholder?: string | null
    settings?: FieldSettings | null
  },
>(field: T, ctx: CoverButtonResolveContext = {}): T {
  const label =
    typeof field.label === 'string' && field.label.includes('{{')
      ? resolveTemplateTokens(field.label, ctx)
      : field.label
  const placeholder =
    typeof field.placeholder === 'string' && field.placeholder.includes('{{')
      ? resolveTemplateTokens(field.placeholder, ctx)
      : field.placeholder
  const settings = applyTemplatesToFieldSettings(field.settings, ctx)
  if (label === field.label && placeholder === field.placeholder && settings === field.settings) {
    return field
  }
  return { ...field, label, placeholder, settings }
}

export function resolveCoverButtonLabel(
  page: Pick<FormPage, 'buttonText'>,
  ctx: CoverButtonResolveContext = {},
): string {
  return resolveCoverButtonText(getCoverButtonText(page), ctx)
}

/** Garde-fou taille data URL avant persist (évite explosion pages_json). */
export const MAX_INLINE_DATA_URL_CHARS = 180_000 // ~135 Ko base64 ≈ image compressée

export function isOversizedDataUrl(url: string): boolean {
  return url.startsWith('data:') && url.length > MAX_INLINE_DATA_URL_CHARS
}

export function coverMediaPersistErrorMessage(status?: number): string {
  if (status === 413) {
    return 'Image trop volumineuse pour être enregistrée. Compressez-la ou réessayez après upload serveur.'
  }
  if (status != null && status >= 500) {
    return 'Impossible d’enregistrer l’image de couverture. Réessayez avec une image plus légère.'
  }
  return 'Impossible d’enregistrer l’image de couverture. Vérifiez la taille du fichier (max 5 Mo).'
}

/** YYYY-MM-DD utilitaire (tests / debug). */
export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}
