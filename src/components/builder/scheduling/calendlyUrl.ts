const CALENDLY_HOST = /(^|\.)calendly\.com$/i

export function parseCalendlyUrl(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const url = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`)
    if (!CALENDLY_HOST.test(url.hostname)) return null
    const path = url.pathname.replace(/\/+$/, '')
    if (!path || path === '/') return null
    return `https://calendly.com${path}`
  } catch {
    return null
  }
}

export function eventNameFromCalendlyUrl(url: string): string {
  const parsed = parseCalendlyUrl(url)
  if (!parsed) return ''
  const slug = new URL(parsed).pathname.split('/').filter(Boolean)[1] ?? ''
  if (!slug) return 'Événement Calendly'
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function calendlyEmbedSrc(
  url: string,
  prefills?: { name?: string; email?: string },
): string {
  const parsed = parseCalendlyUrl(url) ?? url.trim()
  const params = new URLSearchParams()
  params.set('hide_gdpr_banner', '1')
  params.set('embed_type', 'Inline')
  const name = prefills?.name?.trim()
  const email = prefills?.email?.trim()
  if (name) params.set('name', name)
  if (email) params.set('email', email)
  const separator = parsed.includes('?') ? '&' : '?'
  return `${parsed}${separator}${params.toString()}`
}

export function formatCalendlyBookingValue(): string {
  const when = new Date().toLocaleString('fr-FR', {
    dateStyle: 'long',
    timeStyle: 'short',
  })
  return `Réservé via Calendly · ${when}`
}
