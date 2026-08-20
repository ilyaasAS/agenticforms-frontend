import { useEffect } from 'react'
import { GOOGLE_CALENDAR_OAUTH_MESSAGE } from '../../../api/googleCalendarApi'

export function GoogleCalendarOAuthCallbackPage() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const ok = params.get('ok') === '1'
    const error = params.get('error') || undefined
    if (window.opener && !window.opener.closed) {
      window.opener.postMessage(
        { type: GOOGLE_CALENDAR_OAUTH_MESSAGE, ok, error },
        window.location.origin,
      )
    }
    window.close()
  }, [])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white px-6 text-center text-sm text-slate-600">
      <p>Connexion Google Calendar en cours…</p>
      <p className="text-slate-400">Vous pouvez fermer cette fenêtre.</p>
    </div>
  )
}
