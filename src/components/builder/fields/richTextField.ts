import { escapeHtml } from '../ending/sanitizeEndingHtml'

export const DEFAULT_RICH_TEXT_LABEL = 'Tapez votre question ici'

const ALLOWED = new Set([
  'B',
  'STRONG',
  'I',
  'EM',
  'S',
  'STRIKE',
  'DEL',
  'CODE',
  'H1',
  'H2',
  'H3',
  'UL',
  'OL',
  'LI',
  'P',
  'DIV',
  'BR',
  'A',
  'SPAN',
])

function isSafeHref(href: string): boolean {
  const trimmed = href.trim()
  if (!trimmed) return false
  const lower = trimmed.toLowerCase()
  return (
    lower.startsWith('https://') ||
    lower.startsWith('http://') ||
    lower.startsWith('mailto:') ||
    lower.startsWith('/') ||
    lower.startsWith('#')
  )
}

/** Sanitize HTML du champ Texte enrichi. */
export function sanitizeRichTextHtml(raw: string): string {
  if (!raw || typeof raw !== 'string') return ''
  if (typeof document === 'undefined') {
    return escapeHtml(raw.replace(/<[^>]*>/g, ''))
  }

  const template = document.createElement('template')
  template.innerHTML = raw

  const cleanTree = (node: Node): DocumentFragment => {
    const out = document.createDocumentFragment()
    node.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        out.appendChild(document.createTextNode(child.textContent ?? ''))
        return
      }
      if (child.nodeType !== Node.ELEMENT_NODE) return
      const el = child as HTMLElement
      const tag = el.tagName
      if (!ALLOWED.has(tag)) {
        out.appendChild(cleanTree(el))
        return
      }
      const next = document.createElement(tag === 'STRIKE' || tag === 'DEL' ? 's' : tag.toLowerCase())
      if (tag === 'A') {
        const href = el.getAttribute('href')
        if (href && isSafeHref(href)) next.setAttribute('href', href.trim())
        next.setAttribute('rel', 'noopener noreferrer')
        next.setAttribute('target', '_blank')
      }
      next.appendChild(cleanTree(el))
      out.appendChild(next)
    })
    return out
  }

  const cleaned = document.createElement('div')
  cleaned.appendChild(cleanTree(template.content))
  return cleaned.innerHTML
}

export function toEditableRichTextHtml(value: string): string {
  if (!value) return ''
  if (/<[a-z][\s\S]*>/i.test(value)) return sanitizeRichTextHtml(value)
  return escapeHtml(value).replace(/\n/g, '<br>')
}

export function normalizeEditableRichTextHtml(html: string): string {
  const cleaned = sanitizeRichTextHtml(html)
  if (typeof document === 'undefined') return cleaned
  const probe = document.createElement('div')
  probe.innerHTML = cleaned
  if (!(probe.textContent ?? '').trim()) return ''
  return cleaned
}

export function plainTextFromRichHtml(raw: string): string {
  if (!raw) return ''
  if (typeof document === 'undefined') {
    return raw.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  }
  const probe = document.createElement('div')
  probe.innerHTML = /<[a-z][\s\S]*>/i.test(raw)
    ? sanitizeRichTextHtml(raw)
    : escapeHtml(raw)
  return (probe.textContent ?? '').replace(/\s+/g, ' ').trim()
}

export function isRichTextEmpty(raw: string | null | undefined): boolean {
  return !plainTextFromRichHtml(raw ?? '')
}
