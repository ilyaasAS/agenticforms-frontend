import { unwrapTokenPillsFromHtml } from '../logic/templateTokenPills'

/** Échappe le texte brut pour insertion HTML. */
export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Défait les `&amp;amp;nbsp;` / `&amp;nbsp;` accumulés par des escapes répétés.
 * Ne convertit pas `&lt;` en `<` (évite de recréer des balises).
 */
export function decodeOverEscapedHtmlEntities(raw: string): string {
  if (!raw) return ''
  let current = raw
  for (let i = 0; i < 8; i++) {
    const next = current.replace(/&amp;(?=amp;|nbsp;|lt;|gt;|quot;|#)/gi, '&')
    if (next === current) break
    current = next
  }
  return current
}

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

function sanitizeStyleColor(style: string | null): string | null {
  if (!style) return null
  const match = /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(style)
  if (!match) return null
  const color = match[1].trim()
  if (
    !/^(#[0-9a-f]{3,8}|rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)|rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*[\d.]+\s*\)|[a-z]+)$/i.test(
      color,
    )
  ) {
    return null
  }
  return `color: ${color}`
}

const ALLOWED = new Set([
  'B',
  'STRONG',
  'I',
  'EM',
  'U',
  'SPAN',
  'A',
  'BR',
  'FONT',
  'UL',
  'OL',
  'LI',
  'P',
  'DIV',
])

/**
 * Sanitize léger pour le HTML de formatage Merci (gras / italique / lien / couleur).
 */
export function sanitizeEndingHtml(raw: string): string {
  if (!raw || typeof raw !== 'string') return ''
  const decoded = decodeOverEscapedHtmlEntities(raw)
  if (typeof document === 'undefined') {
    return escapeHtml(decoded.replace(/<[^>]*>/g, '').replace(/&nbsp;/gi, ' '))
  }

  const template = document.createElement('template')
  template.innerHTML = decoded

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

      // execCommand('foreColor') produit souvent <font color="…"> → normalise en <span style="color:…">
      if (tag === 'FONT') {
        const next = document.createElement('span')
        const color = el.getAttribute('color')?.trim() ?? ''
        if (color && /^(#[0-9a-f]{3,8}|[a-z]+)$/i.test(color)) {
          next.setAttribute('style', `color: ${color}`)
        }
        next.appendChild(cleanTree(el))
        out.appendChild(next)
        return
      }

      const next = document.createElement(tag.toLowerCase())
      if (tag === 'A') {
        const href = el.getAttribute('href') ?? ''
        if (isSafeHref(href)) {
          next.setAttribute('href', href.trim())
          next.setAttribute('target', '_blank')
          next.setAttribute('rel', 'noopener noreferrer')
        }
      }
      if (tag === 'SPAN') {
        const colorStyle = sanitizeStyleColor(el.getAttribute('style'))
        if (colorStyle) next.setAttribute('style', colorStyle)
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

/** Convertit une valeur stockée (texte brut ou HTML) en HTML éditable. */
export function toEditableEndingHtml(value: string): string {
  if (!value) return ''
  const decoded = decodeOverEscapedHtmlEntities(value)
  if (/<[a-z][\s\S]*>/i.test(decoded) || /&(?:nbsp|amp|lt|gt|quot|#\d+|#x[0-9a-f]+);/i.test(decoded)) {
    return sanitizeEndingHtml(decoded)
  }
  return escapeHtml(decoded).replace(/\n/g, '<br>')
}

/** Normalise le HTML issu du contentEditable avant persistance. */
export function normalizeEditableEndingHtml(html: string): string {
  const unwrapped = unwrapTokenPillsFromHtml(html)
  const cleaned = sanitizeEndingHtml(unwrapped)
  if (typeof document === 'undefined') return cleaned
  const probe = document.createElement('div')
  probe.innerHTML = cleaned
  if (!(probe.textContent ?? '').trim()) return ''
  return cleaned
}

/** Ajoute un jeton (`{{calc:…}}`) au HTML Merci sans recoller les entités. */
export function appendEndingToken(current: string | null | undefined, token: string): string {
  const base = decodeOverEscapedHtmlEntities(current ?? '')
  if (!base) return token
  if (/\s$/.test(base) || /&nbsp;$/i.test(base)) return `${base}${token}`
  return `${base} ${token}`
}

/** Texte brut pour labels (onglets, menus) — jamais de balises HTML. */
export function plainTextFromEndingHtml(raw: string): string {
  if (!raw) return ''
  if (typeof document === 'undefined') {
    return decodeOverEscapedHtmlEntities(raw)
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  }
  const probe = document.createElement('div')
  probe.innerHTML = sanitizeEndingHtml(raw)
  return (probe.textContent ?? '').replace(/\s+/g, ' ').trim()
}

/** Préfixe https:// si l’URL n’a pas de schéma sûr. */
export function ensureEndingLinkUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  const lower = trimmed.toLowerCase()
  if (
    lower.startsWith('https://') ||
    lower.startsWith('http://') ||
    lower.startsWith('mailto:') ||
    lower.startsWith('/') ||
    lower.startsWith('#')
  ) {
    return trimmed
  }
  return `https://${trimmed}`
}

const CUSTOM_HTML_ALLOWED = new Set([
  ...ALLOWED,
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'SECTION',
  'ARTICLE',
  'HEADER',
  'FOOTER',
  'MAIN',
  'FIGURE',
  'FIGCAPTION',
  'BLOCKQUOTE',
  'PRE',
  'CODE',
  'TABLE',
  'THEAD',
  'TBODY',
  'TR',
  'TH',
  'TD',
  'IMG',
  'HR',
  'SMALL',
  'SUB',
  'SUP',
])

function isSafeImageSrc(src: string): boolean {
  const trimmed = src.trim()
  if (!trimmed) return false
  const lower = trimmed.toLowerCase()
  return (
    lower.startsWith('https://') ||
    lower.startsWith('http://') ||
    lower.startsWith('data:image/') ||
    lower.startsWith('/')
  )
}

/**
 * Sanitize pour le bloc HTML personnalisé (aperçu éditeur / rendu sans scripts).
 * Retire toujours script / iframe / handlers.
 */
export function sanitizeCustomEndingHtml(raw: string): string {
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
      if (tag === 'SCRIPT' || tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED') {
        return
      }
      if (!CUSTOM_HTML_ALLOWED.has(tag)) {
        out.appendChild(cleanTree(el))
        return
      }

      if (tag === 'FONT') {
        const next = document.createElement('span')
        const color = el.getAttribute('color')?.trim() ?? ''
        if (color && /^(#[0-9a-f]{3,8}|[a-z]+)$/i.test(color)) {
          next.setAttribute('style', `color: ${color}`)
        }
        next.appendChild(cleanTree(el))
        out.appendChild(next)
        return
      }

      const next = document.createElement(tag.toLowerCase())
      if (tag === 'A') {
        const href = el.getAttribute('href') ?? ''
        if (isSafeHref(href)) {
          next.setAttribute('href', href.trim())
          next.setAttribute('target', '_blank')
          next.setAttribute('rel', 'noopener noreferrer')
        }
      }
      if (tag === 'IMG') {
        const src = el.getAttribute('src') ?? ''
        if (isSafeImageSrc(src)) {
          next.setAttribute('src', src.trim())
          const alt = el.getAttribute('alt')
          if (alt) next.setAttribute('alt', alt)
        } else {
          return
        }
      }
      if (tag === 'SPAN' || tag === 'P' || tag === 'DIV' || /^H[1-6]$/.test(tag)) {
        const style = el.getAttribute('style')
        if (style && style.length < 500) {
          // Autorise styles simples (pas d’expression / url javascript)
          if (!/expression|javascript:|behavior/i.test(style)) {
            next.setAttribute('style', style)
          }
        }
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

/** Document HTML complet pour iframe srcDoc (CSS + corps). */
export function buildEndingHtmlSrcDoc(html: string, css?: string, allowScripts = false): string {
  const body = allowScripts ? html : sanitizeCustomEndingHtml(html)
  const style = (css ?? '').replace(/<\/style/gi, '<\\/style')
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><base target="_blank"/><style>
html,body{margin:0;padding:12px;font-family:system-ui,-apple-system,sans-serif;color:#0f172a;background:#fff;}
img{max-width:100%;height:auto;}
${style}
</style></head><body>${body}</body></html>`
}

/**
 * CSS limité à un conteneur (mode sans iframe).
 * Utilise @scope pour ne pas polluer l’éditeur / la page.
 */
export function scopedEndingCss(css: string, scopeClass: string): string {
  const cleaned = css.replace(/<\/style/gi, '').trim()
  if (!cleaned || !scopeClass) return ''
  return `@scope (.${scopeClass}) {\n${cleaned}\n}`
}

