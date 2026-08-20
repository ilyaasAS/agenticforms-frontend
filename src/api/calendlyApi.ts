import { apiRequest } from './client'

export type CalendlyStatus = {
  configured: boolean
  connected: boolean
  email: string | null
}

export type CalendlyEventType = {
  uri: string
  name: string
  schedulingUrl: string
  durationMinutes: number | null
  active: boolean
}

export function getCalendlyStatus(): Promise<CalendlyStatus> {
  return apiRequest<CalendlyStatus>('/v1/integrations/calendly')
}

export function listCalendlyEventTypes(): Promise<{ events: CalendlyEventType[] }> {
  return apiRequest<{ events: CalendlyEventType[] }>('/v1/integrations/calendly/event-types')
}

export function disconnectCalendly(): Promise<void> {
  return apiRequest<void>('/v1/integrations/calendly', { method: 'DELETE' })
}

export const CALENDLY_OAUTH_MESSAGE = 'calendly-oauth'

export type CalendlyOAuthResult = {
  ok: boolean
  error?: string
}

export function calendlyOAuthErrorMessage(code?: string | null): string {
  switch (code) {
    case 'not_configured':
      return 'Calendly n’est pas encore configuré. Ajoutez CALENDLY_CLIENT_ID et CALENDLY_CLIENT_SECRET, puis redémarrez le backend.'
    case 'popup_blocked':
      return 'Autorisez les pop-ups pour connecter Calendly.'
    case 'cancelled':
    case 'access_denied':
      return 'Connexion Calendly annulée.'
    case 'oauth_failed':
      return 'Impossible de connecter Calendly. Réessayez.'
    default:
      return 'Impossible de connecter Calendly. Réessayez.'
  }
}

export function startCalendlyOAuth(options?: { switchAccount?: boolean }): Promise<CalendlyOAuthResult> {
  return new Promise((resolve) => {
    const authorizePath = options?.switchAccount
      ? '/api/v1/integrations/calendly/authorize?switch=1'
      : '/api/v1/integrations/calendly/authorize'
    const popup = window.open(
      options?.switchAccount ? '/integrations/calendly/switch' : authorizePath,
      'calendly-oauth',
      'popup=yes,width=520,height=740,menubar=no,toolbar=no,status=no',
    )
    if (!popup) {
      resolve({ ok: false, error: 'popup_blocked' })
      return
    }

    let settled = false
    const timer = window.setInterval(() => {
      if (popup.closed) {
        finish({ ok: false, error: 'cancelled' })
      }
    }, 400)

    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return
      const data = event.data as { type?: string; ok?: boolean; error?: string } | null
      if (!data || data.type !== CALENDLY_OAUTH_MESSAGE) return
      finish({ ok: Boolean(data.ok), error: data.error })
    }

    function finish(result: CalendlyOAuthResult) {
      if (settled) return
      settled = true
      window.clearInterval(timer)
      window.removeEventListener('message', onMessage)
      resolve(result)
    }

    window.addEventListener('message', onMessage)
  })
}
