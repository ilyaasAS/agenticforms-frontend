import type { FormQuestion } from '../../dashboard/forms/formData'
import type { Calculation } from './types'

export type TokenLabelContext = {
  questions?: FormQuestion[]
  calculations?: Calculation[]
}

export type TemplateSegment =
  | { type: 'text'; text: string }
  | { type: 'token'; raw: string; inner: string }

const TOKEN_RE = /\{\{\s*([^}]+?)\s*\}\}/g

const DATE_LABELS: Record<string, string> = {
  'date.today': "Aujourd'hui",
  'date.yesterday': 'Hier',
  'date.tomorrow': 'Demain',
  'date.now': 'Heure actuelle',
}

const CONTACT_LABELS: Record<string, string> = {
  'contact.name': 'Nom',
  'contact.email': 'E-mail',
  'contact.phone': 'Téléphone',
  'contact.company': 'Entreprise',
}

export function parseTemplateSegments(value: string): TemplateSegment[] {
  const segments: TemplateSegment[] = []
  const re = new RegExp(TOKEN_RE.source, 'g')
  let last = 0
  let match: RegExpExecArray | null
  while ((match = re.exec(value)) != null) {
    if (match.index > last) {
      segments.push({ type: 'text', text: value.slice(last, match.index) })
    }
    segments.push({ type: 'token', raw: match[0], inner: match[1].trim() })
    last = match.index + match[0].length
  }
  if (last < value.length) {
    segments.push({ type: 'text', text: value.slice(last) })
  }
  return segments
}

export function templateHasTokens(value: string | null | undefined): boolean {
  return Boolean(value && value.includes('{{'))
}

export function tokenDisplayLabel(inner: string, ctx: TokenLabelContext = {}): string {
  const field = /^field:(\d+)$/.exec(inner)
  if (field) {
    const id = Number(field[1])
    const question = ctx.questions?.find((item) => item.id_question === id)
    const label = question?.texte_question?.trim()
    return label && label.length > 0 ? label : `Champ ${id}`
  }
  const calc = /^calc:(.+)$/.exec(inner)
  if (calc) {
    const found = ctx.calculations?.find((item) => item.id === calc[1])
    const name = found?.name?.trim()
    return name && name.length > 0 ? name : 'Calcul'
  }
  if (inner.startsWith('url.')) {
    const key = inner.slice(4).trim()
    return key || 'URL'
  }
  if (DATE_LABELS[inner]) return DATE_LABELS[inner]
  const plus = /^date\.plus_days:(-?\d+)$/.exec(inner)
  if (plus) {
    const n = Number(plus[1])
    if (n === 7) return 'Dans 7 jours'
    if (n === 30) return 'Dans 30 jours'
    return n >= 0 ? `Dans ${n} j` : `Il y a ${Math.abs(n)} j`
  }
  if (CONTACT_LABELS[inner]) return CONTACT_LABELS[inner]
  return inner
}

export function removeTokenAt(value: string, rawToken: string, occurrence: number): string {
  let seen = 0
  return value.replace(/\{\{\s*[^}]+?\s*\}\}/g, (full) => {
    if (full === rawToken) {
      if (seen === occurrence) return ''
      seen += 1
    }
    return full
  })
}

/** Classes pastille Fillout (fond clair, texte bleu). */
export const TOKEN_PILL_CLASS =
  'af-token-pill inline-flex max-w-full items-center gap-0.5 rounded-md bg-[#e8f1ff] px-1.5 py-0.5 text-[13px] font-semibold leading-5 text-[#2563eb] align-baseline'

export const TOKEN_PILL_X_CLASS =
  'af-token-x ml-0.5 cursor-pointer px-0.5 text-[11px] font-bold leading-none text-slate-400 hover:text-slate-600'

function innerFromRawToken(raw: string): string {
  return raw.replace(/^\{\{\s*|\s*\}\}$/g, '').trim()
}

export function unwrapTokenPillsFromHtml(html: string): string {
  if (!html || typeof document === 'undefined') return html
  const root = document.createElement('div')
  root.innerHTML = html
  root.querySelectorAll('[data-token]').forEach((el) => {
    const token = el.getAttribute('data-token') ?? ''
    el.replaceWith(document.createTextNode(token))
  })
  return root.innerHTML
}

export function wrapTokensInEditableHtml(html: string, ctx: TokenLabelContext = {}): string {
  if (!html || typeof document === 'undefined') return html
  const root = document.createElement('div')
  root.innerHTML = html
  const walk = (node: Node) => {
    if (node instanceof HTMLElement && node.dataset.token) return
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? ''
      if (!text.includes('{{')) return
      const frag = document.createDocumentFragment()
      for (const part of parseTemplateSegments(text)) {
        if (part.type === 'text') {
          if (part.text) frag.appendChild(document.createTextNode(part.text))
          continue
        }
        frag.appendChild(createTokenPillElement(part.raw, ctx))
      }
      node.parentNode?.replaceChild(frag, node)
      return
    }
    ;[...node.childNodes].forEach(walk)
  }
  walk(root)
  return root.innerHTML
}

export function createTokenPillElement(rawToken: string, ctx: TokenLabelContext = {}): HTMLSpanElement {
  const span = document.createElement('span')
  span.className = TOKEN_PILL_CLASS
  span.contentEditable = 'false'
  span.spellcheck = false
  span.dataset.token = rawToken
  const label = document.createElement('span')
  label.textContent = tokenDisplayLabel(innerFromRawToken(rawToken), ctx)
  const x = document.createElement('span')
  x.className = TOKEN_PILL_X_CLASS
  x.dataset.tokenRemove = '1'
  x.textContent = '×'
  span.append(label, x)
  return span
}

export function tokenPillInsertHtml(rawToken: string, ctx: TokenLabelContext = {}): string {
  if (typeof document === 'undefined') return rawToken
  const wrap = document.createElement('div')
  wrap.appendChild(createTokenPillElement(rawToken, ctx))
  return `${wrap.innerHTML}&nbsp;`
}
